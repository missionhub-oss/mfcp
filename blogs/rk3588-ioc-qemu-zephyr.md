---
title: "RK3588 引脚复用实战：Zephyr Pinctrl 驱动与 QEMU Pinmux 建模"
summary: "以 ROCK 5B 排针 8（GPIO0_B5）与排针 10（GPIO0_B6）的 UART2 复用为例，完整拆解 RK3588 两级 IOC 寄存器与 HIWORD 写入机制、Zephyr Pinctrl 静态设备树展开与后端实现、QEMU QOM/qdev 动态信号路由与板级排针建模，以及上游评审反馈和 AI Agent 协作经验。"
date: "2026-12-03"
published_at: "2026-12-03"
author: "王雅鹏"
tags: ["Zephyr", "QEMU", "RK3588", "Pinctrl", "MFCP"]
cover: "assets/rk3588-ioc-qemu-zephyr/slide-01.webp"
cover_alt: "RK3588 引脚复用：Zephyr Pinctrl 驱动与 QEMU Pinmux 建模封面页"
video_url: "https://www.bilibili.com/video/BV1j6kWzHETQ/"
slides_path: "slides/rk3588-ioc-qemu-zephyr-2026-12-03.pptx"
---

> 这篇博客文章整理自 2026 年 12 月 3 日 MFCP 开源实践分享《RK3588 引脚复用：Zephyr Pinctrl 驱动与 QEMU Pinmux 建模》。

我是来自中北大学的王雅鹏（GitHub ID：`yydawx`），此前主要在 openEuler 社区做过嵌入式 Linux 相关贡献，加入 MFCP 后开始深入参与 Zephyr 和 QEMU 的底层开发。前两周我故意挑选了围绕同一项硬件功能的「正反手」两个任务：一边在 Zephyr 上游实现 RK3588 的 `pinctrl` 驱动（[zephyrproject-rtos/zephyr#125901](https://github.com/zephyrproject-rtos/zephyr/pull/125901)），另一边在 QEMU 上为 RK3588 和 Radxa ROCK 5B 建模 `IOC` 引脚复用子系统（[processmission/qemu#59](https://github.com/processmission/qemu/pull/59)）。

![RK3588 引脚复用：Zephyr Pinctrl 驱动与 QEMU Pinmux 建模封面页](assets/rk3588-ioc-qemu-zephyr/slide-01.webp)

站在 QEMU 硬件建模的角度，我要关心的是：当操作系统写下寄存器、更新输出电平时，这套变化如何一路传到板子的物理排针上；站在 Zephyr 驱动开发的角度，我要关心的则是：如何按框架契约把板级设备树配置准确翻译成寄存器写入，驱动硬件按预期工作。把同一块模块的硬件侧和驱动侧连起来做完，对芯片到操作系统的整条链路会有透彻得多的理解。

## 从排针到芯片：RK3588 引脚复用与 IOC 寄存器

做嵌入式板级开发时，翻开芯片手册往往会发现同一个物理引脚旁边标着一长串可选功能：既可以当通用 GPIO，也可以切到 UART、PWM 或 I2C，只是同一时刻只能启用其中一路。以 Radxa ROCK 5B 的 40-pin 排针 8 为例，板上走线固定连到 RK3588 的 `GPIO0_B5` pad。软件把它配成 GPIO 输出时，可以控制外部模块的使能脚；把它切到 UART2 TX 时，发送寄存器里的字节就会沿着同一根排针送到外部模块的 RX。引脚复用（Pinmux / IOMUX）本质上就是给同一个 pad 选择一条芯片内部的信号路径。

![同一个排针可以输出 GPIO 电平或 UART 信号](assets/rk3588-ioc-qemu-zephyr/slide-02.webp)

再把完整串口通信展开看：当 UART2 选择 `M0` 路由时，TX 和 RX 各自占用一个独立的 pad——`UART2 TX` 经 `GPIO0_B5` 接到排针 8 并连向外部模块的 RX，外部模块的 TX 经排针 10 进入 `GPIO0_B6` 再送给 `UART2 RX`。板级设备树负责声明每个外设需要哪一组 pad 及对应功能，Zephyr 的 Pinctrl 驱动则负责把这些声明写进 RK3588 的 IOC（I/O Controller）寄存器。

![UART2 的 TX 和 RX 分别占用一个 pad](assets/rk3588-ioc-qemu-zephyr/slide-03.webp)

RK3588 的 IOC 并不把所有配置都堆在一个连续的平坦区域里，而是从 `0xFD5F0000` 起拆成 8 个寄存器窗口（Zephyr 一共映射 64 KiB 地址空间）。一次具体的寄存器写入，地址由「IOC 基址 + 窗口偏移 + 寄存器偏移」三部分拼出来：

| 窗口 | 窗口偏移 | `GPIO0_B5` 相关寄存器偏移 | 实际物理地址 | 作用 |
| --- | --- | --- | --- | --- |
| `PMU2_IOC` | `0x4000` | `0x00` | `0xFD5F4000` | `GPIO0_B5` 一级复用选择 |
| `BUS_IOC` | `0x8000` | `0x0C` | `0xFD5F800C` | `GPIO0_B5` 二级复用选择 |

![一次 IOC 写入要先找到寄存器地址](assets/rk3588-ioc-qemu-zephyr/slide-04.webp)

需要特别注意，引脚复用远不止「选功能号」这一件事。从 GPIO 切到 PWM、I2C 或 UART 时，对应的电气配置也会发生变化：

- **Pin Selector**：写入功能编码，决定 pad 接入哪一路内部外设信号。
- **PULL**：线路无人驱动时，由片内弱上拉或弱下拉提供默认电平。
- **IE / SMT**：`IE`（Input Enable）控制输入路径开关，`SMT` 控制施密特触发器迟滞特性；例如把排针 10 切到 `UART2 RX` 后，还必须打开 `IE`，外部电平才能真正进入接收路径。
- **DRIVE / PDIS**：`DRIVE` 设置输出驱动强度，`PDIS` 可在输出使能时抑制片内弱上下拉。

![引脚选择字段与电气属性配置](assets/rk3588-ioc-qemu-zephyr/slide-05.webp)

RK3588 的另一处硬件细节在于**两级复用选择**。以 `GPIO0_B5`（pad 13）为例，单靠写入单个寄存器还无法完成全部功能选择：第一级先看 `PMU2_IOC` 的 `0xFD5F4000[7:4]`，写 `0` 选择 GPIO，写 `8` 则表示把选择权交给第二级 `BUS_IOC`；当第一级为 `8` 时，再看 `BUS_IOC` 的 `0xFD5F800C[7:4]`，写 `9` 选 `I2C1 SCL`，写 `10`（`0xA`）才真正选中 `UART2 TX`。把 TRM 手册里的寄存器表和板卡原理图上的排针接线对上，硬件侧的规则就完全清楚了。

![GPIO0_B5 的两级复用选择](assets/rk3588-ioc-qemu-zephyr/slide-06.webp)

## Zephyr Pinctrl 驱动：从设备树到 HIWORD 写入

如果只是为了点亮某个外设，直接往几个寄存器地址写死数值其实并不难；真正的难点在于如何完整融入 Zephyr 的 `pinctrl` 子系统契约。如果没有 `pinctrl` 子系统，进入 Zephyr 后所有引脚复用就只能完全依赖引导程序提前设好，既不灵活也难以复用。接入 `pinctrl` 后，整条数据流分成三层：

1. **设备树（数据描述层）**：板级 DTS 声明 `UART2` 的 TX、RX 使用哪些 pad 以及上下拉、输入使能等电气属性。
2. **构建期（翻译层）**：`PINCTRL_DT_DEFINE()` 沿设备树引用展开配置，在编译期直接生成静态 C 引脚数组，每个元素描述一个 pad。
3. **运行期（执行层与消费侧）**：外设驱动初始化时请求 `default` 状态，`pinctrl` 框架查表找到对应静态数组，再交由 RK3588 后端定位寄存器和位段执行写入。

![Zephyr 怎样把板级配置写进 IOC](assets/rk3588-ioc-qemu-zephyr/slide-07.webp)

在数据描述层，我在 `dts/arm64/rockchip/rk3588-pinctrl.dtsi` 中声明了起始于 `0xFD5F0000`、长度为 64 KiB、默认 `disabled` 的 IOC 节点，并在 `dts/bindings/pinctrl/rockchip,rk3588-pinctrl.yaml` 中定义了控制器下的嵌套状态与引脚组（group）约束。同时在 `include/zephyr/dt-bindings/pinctrl/rockchip-rk3588.h` 中统一了 DTS 与 C 端共用的 `pinmux` 整数编码：`bank` 占 `[11:9]`，`pin` 占 `[8:4]`，`function` 占 `[3:0]`。

![IOC 节点、binding 和 pinmux cell](assets/rk3588-ioc-qemu-zephyr/slide-08.webp)

以板级 `boards/radxa/rock_5b/rock_5b-pinctrl.dtsi` 中的 UART2 为例，板级 DTS 通过 `&uart2` 引用 SoC 节点并挂上 `pinctrl-0 = <&uart2_default>`、`pinctrl-names = "default"`。`uart2_default` 节点内部拆成 `group1`（TX）和 `group2`（RX）两个组——之所以引入「组」的概念，是因为同一组内的所有引脚共享同一套电气配置。UART2 的 TX 与 RX 电气属性不同（RX 额外需要 `bias-pull-up` 和 `input-enable`），因此拆成两组；如果是 SPI 的四根同属性信号线，就可以直接放进同一个 group 里。

![UART2 节点引用一整份引脚配置](assets/rk3588-ioc-qemu-zephyr/slide-09.webp)

进入编译期翻译层，`soc/rockchip/rk35/rk3588/pinctrl_soc.h` 通过三层设备树宏把整份状态静态展开为 C 数组：第一层遍历 `pinctrl-0` 属性里的全部 phandle 引用（`DT_FOREACH_PROP_ELEM_VARGS`），第二层遍历每个状态节点下的全部 group 子节点（`DT_FOREACH_CHILD_VARGS`），第三层遍历每个 group 里的全部 `pinmux` 元素（`DT_FOREACH_PROP_ELEM`），最终为每个元素生成一条 `pinctrl_soc_pin_t` 记录。上面的 UART2 示例展开后会得到 TX 和 RX 两条记录。

![宏依次遍历状态引用、引脚组和引脚](assets/rk3588-ioc-qemu-zephyr/slide-10.webp)

看一个具体数字就能直观明白编解码过程：`UART2_TX_M0` 对应 `GPIO0_B5`，`bank = 0`，`B5` 在 bank 内的序号是 `8 + 5 = 13`，功能号是 `10`。构建时编码为 `(13 << 4) | 10 = 0xDA`（十进制 `218`）。在生成的 `devicetree_generated.h` 中可以直接核对到这个值，随后 SoC 宏把它拆回 `pin = 13`、`function = 10` 并拼入 `group1` 的上下拉与电气配置枚举，交给后端使用。

![把 UART2 TX 的 0xDA 拆成驱动参数](assets/rk3588-ioc-qemu-zephyr/slide-11.webp)

到了执行层 `drivers/pinctrl/pinctrl_rockchip.c`，后端拿到每条 `pinctrl_soc_pin_t` 记录后按固定流程处理：先调用 `validate_pin()` 校验保留 pad、功能号范围与互斥电气标志，合法后才继续写入；接着按配置项选择对应映射表（驱动强度用 `drive_ranges`，上下拉用 `pull_ranges`），调用 `find_range()` 找到不大于当前 `pin` 的最大起始编号。比如 pad 13 的驱动强度命中起始编号 `12`，直接定位到 `PMU2_IOC + 0x14`。

![后端从一条引脚记录定位寄存器字段](assets/rk3588-ioc-qemu-zephyr/slide-12.webp)

运行时框架通过 `pinctrl_apply_state()` 找到状态对应的静态引脚数组，再调用后端入口 `pinctrl_configure_pins()` 顺序遍历 `pins[0..pin_cnt-1]`，逐个执行 `rk3588_pinctrl_configure_pin()`；只要某一条引脚配置返回错误，循环立即停止并返回错误码。

```c
for (uint8_t i = 0U; (i < pin_cnt) && (ret == 0); i++) {
	ret = rk3588_pinctrl_configure_pin(&pins[i], (uintptr_t)rk3588_ioc_base);
}
return ret;
```

![后端遍历引脚数组并应用配置](assets/rk3588-ioc-qemu-zephyr/slide-13.webp)

电气参数里有一个很容易踩坑的硬件差异：**同样是 25 Ω 驱动强度，在不同引脚上的硬件编码并不相同**。`drive_width` 先根据 pad 所属的 bank 和 bank 内编号判断字段位宽（pad 13 位于 bank 0 第 13 号，对应 3 位字段）；再由 `drive_code` 按位宽查表——25 Ω 在 3 位表里编码是 `5`，在 2 位表里编码却是 `3`，且硬件规定的欧姆值顺序并不单调，必须严格对照 TRM 查表转换。算好编码后，再按槽位下标算出起始位（pad 13 落入下标 1，即 `[6:4]`）。

![同样的 25 Ω 在不同引脚上编码不同](assets/rk3588-ioc-qemu-zephyr/slide-14.webp)

写寄存器时，还要特别留意 RK3588 的 **HIWORD 写使能机制**。普通 32 位寄存器直接整字写入即可，但 RK3588 的 IOC 寄存器把高 16 位用作写使能掩码、低 16 位用作数据，只有高 16 位掩码置 `1` 的对应位才会写入新值（包括把某位清零）。这让多处代码并发修改同一寄存器中不同字段时具备天然的位级原子保护。

以配置 `GPIO0_B5` 为 `UART2_TX_M0` 为例，其 IOMUX 字段占 `[7:4]`，掩码为 `0xF << 4 = 0x00F0`：

- 向 `PMU2_IOC`（`0xFD5F4000`）写入 `0x00F00080`（一级选 `8`）；
- 向 `BUS_IOC`（`0xFD5F800C`）写入 `0x00F000A0`（二级选 `0xA`，其余位保持不变）。

![HIWORD 一笔写入只修改目标字段](assets/rk3588-ioc-qemu-zephyr/slide-15.webp)

消费侧反而是最清爽的一层。`drivers/serial/uart_ns16550.c` 完全不需要了解任何 RK3588 寄存器细节：驱动实例化宏把静态 `pinctrl` 数据指针放进 `pincfg`，初始化时直接调用通用接口 `pinctrl_apply_state(pincfg, PINCTRL_STATE_DEFAULT)`，由框架分发到 RK3588 后端完成全部 IOC 写入。

![NS16550 初始化时应用 default 状态](assets/rk3588-ioc-qemu-zephyr/slide-16.webp)

## QEMU 硬件建模：QOM、IOC 路由与板级排针

切换到反手视角，在 QEMU 中为 RK3588 建模 IOC（`hw/misc/rk3588_ioc.c`）和 ROCK 5B 板级排针（`hw/arm/rock-5b-pinmux.c`）时，核心问题是：**如何拦截 Guest OS 对 IOC 寄存器的每一次读写，并让引脚路由与外部电平变化实时反映出来？**

第一步是用 QOM（QEMU Object Model）注册设备类型。通过 `TypeInfo` 描述 `TYPE_RK3588_IOC`，继承自 `TYPE_SYS_BUS_DEVICE`，在 `RK3588IOCState` 中保存所有模拟寄存器与当前引脚状态，并在 `instance_init` 中初始化各个 MMIO 区域和命名信号端点。

```c
static const TypeInfo rk3588_ioc_info = {
	.name = TYPE_RK3588_IOC,
	.parent = TYPE_SYS_BUS_DEVICE,
	.instance_size = sizeof(RK3588IOCState),
	.instance_init = rk3588_ioc_init,
	.class_init = rk3588_ioc_class_init,
};
```

![QEMU 用 QOM 注册 IOC 设备](assets/rk3588-ioc-qemu-zephyr/slide-17.webp)

接着是设备组装与地址映射：SoC 代码调用 `qdev_new()` 创建 IOC 实例，设备在初始化阶段通过 `memory_region_init_io()` 为每个 IOC 窗口绑定统一的读写回调，并把各自的窗口上下文作为 `opaque` 传进去，再通过 `sysbus_init_mmio()` 和 `sysbus_mmio_map()` 映射到 Guest 物理地址空间。这样一来，当 Zephyr 执行 `sys_write32()` 写 `0xFD5F800C` 时，QEMU 就能立刻路由到 `rk3588_ioc_write()`，且回调凭窗口上下文和偏移 `0x0C` 准确识别出这是 `BUS_IOC` 写入，避免找错功能编码表。

![QEMU 把 IOC 的回调接到 guest 地址](assets/rk3588-ioc-qemu-zephyr/slide-18.webp)

IOMUX 寄存器更新后，引脚功能必须立即生效。假设 pad 13 原先连着 `I2C1 SCL`，Guest 将 `BUS_IOC` 字段从 `9` 改为 `10`：

1. **写回调**：`rk3588_ioc_write()` 按 HIWORD 掩码更新寄存器（若高 16 位为 0 则直接忽略；像 `PMU1` 的 `XIN_CON` 这类非 HIWORD 寄存器单独按普通掩码处理）。寄存器值变化后，调用 `update_register()` 根据窗口与偏移定位受影响的 pad。
2. **重新选路**：`update_pin()` 读取 pad 13 最新的两级 IOMUX 值，匹配路由表后选中 `UART2 TX`。
3. **立即发出新状态**：`update_pin()` 取出 IOC 内预先保存的 `uart_tx_level[2]`，把输出使能设为 `1`，立刻把最新电平和使能状态推送到 pad 13。

![IOMUX 写入后 IOC 立即重算 pad 输出](assets/rk3588-ioc-qemu-zephyr/slide-19.webp)

这里需要厘清一个容易混淆的概念：IOC 并不控制外设本身是开启还是关闭。把 pad 从 I2C 切换到 UART 后，I2C 外设控制器依然在运行，IOC 改变的只是「哪一条内部信号线当前连到外部 pad 上」。在 QEMU 中，这一套内部连线通过 `qdev` 命名 GPIO 端点实现：组装机器时用 `qdev_get_gpio_in_named()` 拿到 IOC 的 `uart-tx[2]` 输入端，再用 `qdev_connect_gpio_out_named()` 把 UART2 的 `tx[0]` 接上去。此后每当 UART2 调用 `qemu_set_irq()` 通知电平变化，IOC 都会把状态记录到 `uart_tx_level[2]`；如果 pad 13 当前选中的正好是 UART2 TX，就立刻调用 `update_pin()` 转发出去，否则只保存不转发，等下次复用切过来时直接生效。

![qdev 接好端点，IOC 按事件传递电平](assets/rk3588-ioc-qemu-zephyr/slide-20.webp)

信号离开 SoC 内部的 pad 13 后，进入板级排针模型 `rock-5b-pinmux`（挂在对象树 `/machine/pinmux` 下）。板级模型按原理图把 IOC 的 `pin-out[13]`（电平）和 `pin-oe[13]`（输出使能）固定接到板级排针数组下标 `7`（即物理排针 8）。之所以要同时传递电平和输出使能，是因为像 I2C 这类开漏总线会区分「主动拉低（`level = 0, OE = 1`）」和「释放线路（`OE = 0`）」——当总线上无人驱动时，板级模型再依据板上上拉把线路拉回高电平。输入方向则反过来：板级模型把外部输入或板上拉解析出的电平送回 IOC，IOC 再按输入使能和复用配置转发给当前选中的 GPIO 或外设接收端。

![从 IOC 的 pad 13 到 ROCK 5B 排针 8](assets/rk3588-ioc-qemu-zephyr/slide-21.webp)

验证硬件模型时，只检查寄存器能不能读回来是不够的，还要用 `qtest` 验证复用切换后**旧路由确实断开、新路由真正接通**。在 `tests/qtest/rk3588-pinmux-test.c` 中，测试用例先把排针 10 接到 `UART2 RX`，再切回 `GPIO0_B6` 并把排针 10 拉低：如果旧路由没有断开，UART2 RX 会跟着被拉低；实际断言同时检查了两端——已断开的 UART2 RX 回到空闲高电平，而 `GPIO0_B6` 准确读到了外部输入的 `0`。

```c
set_mux(qts, RK3588_IOC_PMU2_BASE, 0x00, 8, 0);
qtest_set_irq_in(qts, "/machine/pinmux", "header-in", 9, 0);

g_assert_true(qtest_get_irq(qts, 2));
g_assert_false(qtest_readl(qts, ROCK5B_GPIO0_BASE + GPIO_EXT_PORT_L) &
	       BIT(PIN_GPIO0_B6 % 16));
```

![用 qtest 验证旧路由确实断开](assets/rk3588-ioc-qemu-zephyr/slide-22.webp)

## 上游评审、联调测试与全链路排障

向 Zephyr 上游提交 [zephyrproject-rtos/zephyr#125901](https://github.com/zephyrproject-rtos/zephyr/pull/125901) 的过程让我收获非常大，评审者给出的几条反例直接指出了代码和测试里潜藏的盲区。

第一处是多 phandle 展开缺陷。我最初的实现只取了 `pinctrl-0` 里的第一个 phandle 引用，遇到单状态节点时看不出问题，但评审者直接甩出一个双引用反例 `pinctrl-0 = <&uart_tx &uart_rx>`——在旧路径下，后端拿到的静态数组从一开始就漏掉了 RX。参照 STM32 的属性遍历方式，我把 `Z_PINCTRL_STATE_PINS_INIT` 改成完整的三层遍历，并用「两个引用、三个引脚」的新测试用例把这一场景彻底覆盖。

![上游评审发现多 phandle 状态漏配 RX](assets/rk3588-ioc-qemu-zephyr/slide-23.webp)

另外两条评审意见则直接提升了测试断言的判别力，而且评审者是直接用 `native_sim` 故意改坏驱动代码来检验测试能不能抓到错误：

- **HIWORD 写使能断言**：评审者删掉驱动里的 `mask << 16` 后，我原本的 13 个测试竟然全部通过，说明旧断言没检查高 16 位掩码。补齐完整 32 位写值断言后，去掉掩码会立即触发 8 个测试失败。
- **驱动位宽判别值**：33 Ω 在 2 位表和 3 位表里恰好都编码为 `1`，拿它做测试区分不出位宽逻辑是否正确；评审者建议改用 25 Ω（2 位编码 `3`、3 位编码 `5`），一下子就把两套编码表区分开了。

![上游评审补足写使能和驱动位宽的断言](assets/rk3588-ioc-qemu-zephyr/slide-24.webp)

整体验证层面，我们组合了三层测试来覆盖不同粒度的正确性：

| 测试层次 | 运行方式 | 验证内容 |
| --- | --- | --- |
| Zephyr 原生单元测试 | Twister + `native_sim`（两种配置） | 检验驱动展开、参数校验以及发出的完整 32 位寄存器写值 |
| QEMU 模型测试 | `qtest`（`rk3588-pinmux-test`） | 不起操作系统直接读写 IOC 并驱动命名端点，观察路由切换与电平变化 |
| 客体集成验证 | Zephyr 跑在 QEMU 上 | 客体应用设备树 `pinctrl` 状态并读回 IOC 寄存器核对端到端一致 |

此外，泽文近期提交的 Rockchip GPIO 驱动 PR（[zephyrproject-rtos/zephyr#127047](https://github.com/zephyrproject-rtos/zephyr/pull/127047)）也已经由外部评审者在实体开发板上做过验证，初步证明了这套 `pinctrl` 与 GPIO 链路在真实硬件上工作正常。

![从原生测试到 QEMU 客体集成验证](assets/rk3588-ioc-qemu-zephyr/slide-25.webp)

把 Zephyr 和 QEMU 两端串起来后，排障思路也变得非常立体：正向从板级 DTS 追到宏展开、32 位 HIWORD 写入、QEMU IOC 回调与板级排针 8；一旦发现排针电平与预期不符，就按「板级连线 → IOC 路由 → 寄存器写值 → 设备树配置」反向逐层回查，很快就能锁定行为究竟从哪一层开始偏离。这里也有一个前提——如果用 QEMU 验证 Zephyr 驱动，QEMU 模型本身必须忠实反映手册语义，否则拿错误的基准去测驱动反而会误导自己。

![一笔写入如何改变排针 8 的信号](assets/rk3588-ioc-qemu-zephyr/slide-26.webp)

## AI Agent 辅助底层开发的经验与边界

在这两周的并行开发中，我结合使用了 Codex 和 DeepSeek 来读芯片手册、拆解上游框架、参考既有驱动并迭代代码，也会让 Agent 帮我讲解 diff 或协助整理评审修改（但给维护者的关键回复我依然会自己把关撰写）。实践下来，我最大的感受是：**当前 Agent 阅读芯片手册的准确度已经比较可靠，但多轮迭代后，局部实现很容易偏离项目整体架构和代码规范，必须由人来守住边界。**

![Agent 在开发与评审中的用法](assets/rk3588-ioc-qemu-zephyr/slide-27.webp)

一个非常典型的例子发生在 QEMU 迭代过程中。由于 SPI 和 I2C 两个外设是在不同时间、通过不同提示词分批引入的，我在通读代码时突然觉得不对劲：同属 SoC 外设的两套实现，怎么相关接线和逻辑分散在了 SoC 层和板级两个不同层次？带着这个直觉去追问 Agent，果然确认是一次分层漂移。明确「芯片与 IOC 归 SoC 层、外部排针连线归 ROCK 5B 板级」之后，整套模型的职责立刻清爽了很多。

![QEMU 迭代中的 SPI 与 I2C 分层](assets/rk3588-ioc-qemu-zephyr/slide-28.webp)

另一个在评审中暴露出的高频问题是**硬编码与重复逻辑**。驱动开发涉及大量寄存器地址和位操作，用模型生成代码（尤其是 DeepSeek）时，手册里的数值很容易直接变成散落在各处的 magic number——当时自己核对完范围和偏移觉得完全正确，却忽略了评审者不可能一边看 PR 一边翻几千页手册去猜 `0x01` 代表什么。把硬件差异集中声明到具名常量或查找表里，把规则一致的重复定义用项目既有的宏表达出来，代码的可读性和维护性才会过关。当然，抽不抽函数也要结合直觉权衡，一两行不会复用的逻辑不必强行过度封装。

![评审指出的硬编码与重复逻辑](assets/rk3588-ioc-qemu-zephyr/slide-29.webp)

对于刚接触大型开源项目的新人，我总结出三条比较顺手的协作习惯：

1. **先读手册与框架，再动代码**：动手前先让 Agent 帮你拆解框架（必要时参考树莓派、STM32 等成熟实现），搞清楚关键数据结构（例如 `pinctrl_soc_pin_t`）以及自己的代码应该挂在哪一层；本地先跑通项目要求的静态检查与 C 语言安全规范，避免把基础风格问题留给上游 CI 和维护者。
2. **生成后逐段追 diff**：初期可以让 Agent 规划阅读顺序并逐行讲解 diff，复杂宏的内部展开不必一开始全盘死磕，但必须确认它符合框架惯例，并亲自沿调用链核对职责归属；熟练之后把踩过的代码风格与约束沉淀成自己的提示词规范复用起来。
3. **主动控制实现范围**：开源任务往往只给方向而不替你规定每一处细节。比如 QEMU 建模到 40-pin 排针级别时，串口字节流本来就由 `dw8250` 的 chardev 处理，引脚模型只需表达复用状态、使能和逻辑电平，没必要去逐比特模拟波形，更不可能去模拟板上的模拟电路。同样地，Zephyr 驱动也优先交付可快速验证的核心功能，把 PR 控制在评审者容易消化的合理体量内。

![从读框架到独立审查 diff](assets/rk3588-ioc-qemu-zephyr/slide-30.webp)

归根结底，底层开源贡献最核心的工作，就是**把芯片特有的硬件脾气妥帖地放进项目的通用框架里**：Zephyr 侧沿用 `pinctrl` 状态接口并补全多 phandle 遍历，QEMU 侧按外设、SoC IOC、板级布线清晰分层，提交时把验证收敛成「一个可复现输入 + 一个可观察结果」，让评审者能独立、快速地核对。

![把芯片特性放进项目的通用框架](assets/rk3588-ioc-qemu-zephyr/slide-31.webp)

## 附录：RK3588 TRM 寄存器参考

为了方便对照前文的偏移计算与两级路由示例，下面附上了分享中引用的三张 Rockchip RK3588 TRM V1.0 Part 1 原始寄存器表页及参考资料索引：

- **IOC 基址表**（TRM Part 1 p. 685–686, Table 6-1）：8 个 IOC 寄存器窗口从 `0xFD5F0000` 起始分布。

![RK3588 TRM IOC 基址表](assets/rk3588-ioc-qemu-zephyr/slide-32.webp)

- **`PMU2_IOC` 一级选择**（TRM Part 1 p. 968, `GPIO0B_IOMUX_SEL_H`）：`GPIO0_B5` 位于 `[7:4]`，写入 `0x8` 交由 `BUS_IOC` 二级选择。

![PMU2_IOC 的一级选择寄存器说明](assets/rk3588-ioc-qemu-zephyr/slide-33.webp)

- **`BUS_IOC` 二级选择**（TRM Part 1 p. 985, `GPIO0B_IOMUX_SEL_H`）：`GPIO0_B5` 字段写 `0xA` 选中 `UART2_TX_M0`。

![BUS_IOC 的二级选择寄存器说明](assets/rk3588-ioc-qemu-zephyr/slide-34.webp)

- **完整参考索引**：对应手册页、ROCK 5B 原理图以及两个上游 PR 入口。

![分享参考资料汇总页](assets/rk3588-ioc-qemu-zephyr/slide-35.webp)

## 现场问答

**泽文：你在这次实践中使用了 Zephyr，之前接触过其他 RTOS 吗？相比熟悉的 Linux 开发，在 Zephyr 上开发驱动有哪些不同的体验？**

我之前其实没有在嵌入式开发里正式用过其他 RTOS，过去主要做的是嵌入式 Linux。两者在驱动开发体验上对我来说差别挺大的：以前写 Linux 驱动时，更多是在成熟的高层抽象框架上写应用侧驱动或字符设备，很少真正直面芯片最底层的寄存器位段与读写细节；这次参与 Zephyr 后，才第一次真正系统地接触了芯片级驱动开发。当然 Zephyr 上面同样可以开发接入 I2C 等外设的上层驱动，这一层和 Linux 体验相近，但对我个人而言，从以前偏上层的 Linux 驱动转向 Zephyr 芯片级驱动，是一次非常明显的跨越。

## 相关资源

- 上游 Zephyr PR（已合入）：[zephyrproject-rtos/zephyr#125901](https://github.com/zephyrproject-rtos/zephyr/pull/125901)（`drivers: pinctrl: add Rockchip RK3588 IOC support`）
- MFCP QEMU PR（已合入）：[processmission/qemu#59](https://github.com/processmission/qemu/pull/59)（`hw/arm: add RK3588 IOC pin multiplexing for ROCK 5B`）
- 上游关联评审讨论：[多 phandle 状态展开](https://github.com/zephyrproject-rtos/zephyr/pull/125901#discussion_r4583204728)、[HIWORD 写使能断言](https://github.com/zephyrproject-rtos/zephyr/pull/125901#discussion_r4583232999)、[25 Ω 驱动位宽测试](https://github.com/zephyrproject-rtos/zephyr/pull/125901#discussion_r4583400120)
- Rockchip GPIO 上游 PR：[zephyrproject-rtos/zephyr#127047](https://github.com/zephyrproject-rtos/zephyr/pull/127047)
- RK3588 技术参考手册：[Rockchip RK3588 TRM V1.0 Part 1](https://dl.khadas.com/products/edge2/datasheet/rockchip-rk3588-trm-v1.0-part1.pdf)
- 板卡原理图与资料：[Radxa ROCK 5B 文档与下载](https://docs.radxa.com/en/rock5/rock5b/download)
- QEMU 开发文档：[QEMU qdev API](https://www.qemu.org/docs/master/devel/qdev-api.html)、[QEMU Memory API](https://www.qemu.org/docs/master/devel/memory.html)
- 讲者 GitHub：[yydawx](https://github.com/yydawx)
