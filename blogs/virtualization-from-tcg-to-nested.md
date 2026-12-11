---
title: "虚拟化技术：从软件翻译到嵌套组合"
summary: "以「指令由谁执行、地址由谁翻译、事件由谁投递、代价落在哪一段路径」为主线，从 Popek 与 Goldberg 形式判据出发，拆解 QEMU TCG 动态二进制翻译、Armv8 与 KVM 四维硬件辅助虚拟化，以及 Turtles 与 HyperTurtle 两代嵌套虚拟化的实现机制与跨层优化。"
date: "2026-12-10"
published_at: "2026-12-10"
author: "王靳"
tags: ["Virtualization", "QEMU", "KVM", "ARM", "MFCP"]
cover: "assets/virtualization-from-tcg-to-nested/slide-01.webp"
cover_alt: "虚拟化技术：从软件翻译到嵌套组合封面页"
video_url: "https://www.bilibili.com/video/BV1VvCWzUEFU/"
---

> 这篇博客文章整理自 2026 年 12 月 10 日 MFCP 开源实践分享《虚拟化技术：从软件翻译到嵌套组合》。

我是来自中国科学院大学计算技术研究所的王靳。这份内容原本是我在高级操作系统课程中的期中专题报告，写作过程中也参考了泽文此前在开源训练营中的虚拟化教程。在这次分享里，我围绕同一组问题展开整条技术脉络：**guest 的指令由谁执行、地址由谁翻译、事件由谁投递，以及为此付出的代价落在哪一段路径上**。沿着这条线索，我会依次拆解纯软件动态翻译（QEMU TCG）、硬件辅助虚拟化（Armv8 与 KVM），以及嵌套虚拟化的两篇代表论文——Turtles 如何先把多层语义做对，HyperTurtle 又如何在保证安全与一致性的前提下削减跨层往返。

![虚拟化技术：从软件翻译到嵌套组合封面页](assets/virtualization-from-tcg-to-nested/slide-01.webp)

## 统一分析框架与五十年演进脉络

整篇分享分为五个部分：第 0 部分讨论 Popek 与 Goldberg 在 1974 年给出的形式化判据；第 1 部分通过 `qemu-riscv64` 实测一条 RISC-V 指令流如何经由 TCG 中间表示翻译为 x86-64 机器码；第 2 部分以 Armv8.6-A 与 KVM 为例拆解 EL2、两阶段地址翻译、GICv4 与 SMMUv3；第 3、4 部分分别剖析 Turtles 与 HyperTurtle 两代嵌套虚拟化方案。

为了把不同路线的实现放进同一个坐标系里观察，我将每个系统按 **CPU、内存、中断、设备** 四个工程维度拆解，逐一回答资源与状态由谁控制、关键路径怎样执行、何时需要 hypervisor 介入以及代价落在何处。需要说明的是，这四个维度属于工程分析框架，Popek 与 Goldberg 原文的形式模型明确排除了 I/O 与中断。

另外有两点结构安排值得提前说明。第一，我将软件翻译与硬件辅助并置比较，原因在于二者长期共存于真实系统里：QEMU 既能独立完成跨指令集整机模拟，也能把 CPU 执行交给 KVM，自身保留内存后备、设备模型与整机编排，二者体现的是同一维度上的机制取舍。第二，嵌套虚拟化拆分为两章，因为两篇论文面向不同阶段的问题——Turtles 回答在缺乏架构支持时如何把多层语义做对，HyperTurtle 回答在具备嵌套能力之后如何把跨层往返削减下来，两篇论文报告的性能数字处于不同基准之上，不能直接横向比较。

![报告主线与统一框架](assets/virtualization-from-tcg-to-nested/slide-02.webp)

如果把过去五十年的关键工作排成一条时间线，演进脉络非常清晰：

- **1974 年（Popek & Goldberg, CACM）**：用三条性质定义 VMM，并给出「敏感指令 ⊆ 特权指令」这一可判定的充分条件，把「一台机器能否虚拟化」转化为形式问题。
- **2005 年（Bellard, QEMU, USENIX ATC）**：通过动态翻译把 guest 指令转为宿主机器码，让跨 ISA 整机模拟成为可移植的工程方案（早期实现基于 `dyngen`，现代 QEMU 才演进为 TCG）。
- **2010 年（Ben-Yehuda 等, Turtles, OSDI '10）**：在硬件尚未提供嵌套支持时，依靠软件合成 VMCS、折叠页表与多级设备分配，将多层语义压缩到单层硬件上。
- **2013 年（Intel Haswell VMCS shadowing）**：硬件直接提供 VMCS 影子副本，让 L1 的多数 `vmread`/`vmwrite` 不再陷入 L0，「敏感」与「必须陷入」自此脱钩。
- **2014 年（Dall & Nieh, KVM/ARM, ASPLOS '14）**：借助 EL2、两阶段地址翻译与 split-mode 组织 Arm 平台虚拟化，后续 VHE 等扩展也延续了这一分层。
- **2025 年（Ben Zur 等, HyperTurtle, USENIX ATC '25）**：借助受验证的 eBPF hyperupcall 将 L1 的处理逻辑下放到 L0 就地执行，压缩嵌套虚拟化的关键路径。

贯穿这五十年的分水岭主要有两条：一条决定**谁来执行 guest 指令**（从软件翻译走向硬件原生执行），另一条决定**谁来承担跨层成本**（从陷入后层层转发走向硬件副本与就地处理）。

![五十年的四个转折：从形式判据到跨层优化](assets/virtualization-from-tcg-to-nested/slide-03.webp)

## 形式判据：Popek 与 Goldberg 的定义与边界

### 三条性质与充分条件

Popek 与 Goldberg 在 1974 年的论文中用三条性质定义了虚拟机监视器（VMM）：

1. **等价性（Equivalence）**：程序在 VMM 下运行与在裸机上运行时的行为不可区分，仅允许可用资源数量不同与执行时序不同两类例外。
2. **资源控制（Resource Control）**：VMM 完全掌控内存与外设，程序无法触碰未分配给它的资源，已分配的资源也可以被 VMM 随时收回。
3. **效率（Efficiency）**：统计上占绝大多数的 guest 指令必须由真实处理器直接执行，无需 VMM 介入。

第三条效率性质直接把纯解释器与纯软件模拟器排除在经典 VMM 定义之外。严格来说，QEMU 在跨指令集场景下运行时提升的是动态模拟效率，区别于真实处理器的直接执行。

在此基础上，论文给出了一条著名的**充分条件**：只要架构的**敏感指令集合是特权指令集合的子集**（即所有能观测或修改机器控制状态的指令在用户态执行时都会触发陷入），就一定可以构造出满足上述三条性质的 VMM。trap-and-emulate 是满足该条件时最直观的构造方式，但这条定理本身属于充分条件，满足它只是经典陷入模拟能够成立的前提。同时也要看清原文模型的两个边界：其抽象机器只包含处理器模式与 relocation-bounds 内存模型，明确排除了 I/O 与中断；关于递归虚拟化的讨论还额外要求程序不依赖时序，且不保证多层叠加后的性能开销足够低。

![Popek 与 Goldberg 形式判据：三条性质与充分条件](assets/virtualization-from-tcg-to-nested/slide-04.webp)

### 经典反例：早期 x86 的 `pushf` 与 `popf`

借助这条判据，就能解释为什么上世纪九十年代业界常说「早期 x86 不可虚拟化」。根源在于 x86 存在一批能够观测或修改控制状态、在用户态执行却不会陷入的指令，最典型的反例是 `pushf` 与 `popf`。

```asm
pushf                   ; save EFLAGS to stack; IF = bit 9
popf                    ; restore EFLAGS from stack to toggle interrupts
                        ; when CPL > IOPL, IF modification is silently ignored
cli                     ; contrast: protected by IOPL
                        ; when CPL > IOPL, raises #GP and traps to VMM
```

在 ring 3 执行时，同样用于修改中断使能位 `IF`（bit 9）的 `cli` 和 `sti` 受 IOPL 保护，当 `CPL > IOPL` 时会触发通用保护异常 `#GP` 陷入 VMM；然而 `pushf` 和 `popf` 在 ring 3 直接静默执行，根本不陷入。VMM 能截获 `cli`，却抓不到 `popf`。

这会导致等价性两头失效：如果放任 `IF` 修改真实生效，guest 就会改写宿主机自身的中断开关，破坏资源控制；如果屏蔽其效果，guest 写入 `IF` 静默失效、经由 `pushf` 读回的又是宿主机的中断状态，行为与裸机明显不同。正因经典 trap-and-emulate 抓不住这类指令，VMware 早期采用动态二进制翻译，在执行前把这类敏感指令改写为对 VMM 的调用；直到 2005 年 Intel VT-x 引入 VMCS 并将 `IF` 纳入 guest 状态管理，才从硬件架构层面补上了这一缺口。早期 x86 失效的只是「敏感 ⊆ 特权」这条充分条件，换用二进制翻译或硬件辅助依然能够实现完整虚拟化。

![早期 x86 反例：pushf 与 popf 敏感却不特权](assets/virtualization-from-tcg-to-nested/slide-05.webp)

## 软件虚拟化：QEMU TCG 动态二进制翻译实测

### 为什么一条直线指令流会被切成两个 TB

理解软件虚拟化最直观的方式是亲手跑一个极简程序观察翻译产物。在编译器控制流图里，基本块（Basic Block）内部不含跳转指令；而 QEMU 的执行主循环维护了一张翻译块缓存（TB Cache），按 guest PC 查找已翻译好的 Translation Block（TB），未命中时将 guest 指令先转译为与架构无关的 TCG IR（Tiny Code Generation Intermediate Representation），再经由指令选择与局部寄存器分配生成宿主机汇编并写入缓存执行。

我编写了一段仅包含 10 条指令的 RISC-V 直线程序——三条算术指令、一条 `rdcycle` 读取周期计数器、地址计算与访存、求和及 `ecall` 系统调用退出——中间没有任何跳转指令，在本机 `qemu-riscv64 10.2.1` 上打开 `-d in_asm,op,out_asm` 实测。直觉上这 10 条直线指令应该进入同一个 TB，实际日志却把它切成了两个独立的 `IN:` 块：TB1 包含前 4 条指令（`0x100e8–0x100f0`），TB2 包含后 6 条指令（`0x100f4–0x10108`）。

切点恰好落在 `rdcycle t5` 上，原因有三点：

1. **`rdcycle` 的语义无法压入通用 TCG IR**：TCG IR 仅有百余种与架构无关的基础操作，`rdcycle` 是一次 RISC-V 特有的 CSR 读操作，前端只能生成一条 `call csrr`，将语义交回 C 语言实现的 `helper_csrr` 降级执行。
2. **调用 CSR helper 后，编译期假设不再成立**：CSR 访问可能触发非法指令异常，写类 CSR 还可能修改 `mstatus.MIE`、特权级或页表基址 `satp`。因此 CSR 转译路径会调用 `translator_io_start`，将结束标志 `is_jmp` 设为 `DISAS_TOO_MANY`，强制把当前指令作为本 TB 的最后一条，紧接着发射 `exit_tb` 封块。
3. **TB 的切点由指令语义决定，由控制流以外的副作用触发**：整段程序没有一条分支指令，仍然被切成两段；同时 `call csrr` 本身在 C 调用后是会返回的，封块是 CSR 转译函数主动做出的保守决策。

![QEMU TCG 实测：一条直线指令流被切成两个 TB](assets/virtualization-from-tcg-to-nested/slide-06.webp)

### TB1 拆解：算术折叠、`env` 槽位与 helper 调用约定

把 TB1 的 guest 反汇编（`IN`）、TCG IR（`OP`）与宿主机 x86-64 机器码（`OUT`）逐层对照，可以看到动态翻译背后的四个工程细节：

```asm
; IN · guest disassembly
100e8 li      t0, 3
100ea li      t1, 4
100ec add     t2, t0, t1
100f0 rdcycle t5

; OP · TCG IR
add_i64 x5/t0, $0x0, $0x3
add_i64 x6/t1, $0x0, $0x4
add_i64 x7/t2, x5/t0, x6/t1
call    csrr, $0x0, $1, x30/t5, env, $0xc00
mov_i64 pc, $0x100f4
exit_tb $0x0

; OUT · x86-64 host machine code (TB-relative offsets)
+0x00 mov  -0x10(%rbp), %ebx
+0x05 jl   tb_exit
+0x0f movq $0x3, 0x28(%rbp)
+0x17 movq $0x4, 0x30(%rbp)
+0x1f movq $0x7, 0x38(%rbp)
+0x2b mov  $0xc00, %esi
+0x30 mov  %rbp, %rdi
+0x33 call helper_csrr
+0x3f movq $0x100f4, 0x1230(%rbp)
+0x4a jmp  tb_exit
```

- **guest 寄存器的归宿在 `env` 结构体**：宿主机 `%rbp` 始终指向当前 vCPU 的 `CPUArchState`（`env`），偏移 `0x28(%rbp)` 对应 `gpr[5]`（`t0`），`0x30(%rbp)` 对应 `t1`，`0x38(%rbp)` 对应 `t2`。常量赋值直接写回内存槽位，无需经过宿主机通用寄存器。
- **TCG 优化器会执行常量折叠**：三条算术指令在宿主侧并没有真的生成加法运算，优化器在翻译期把 `3 + 4` 折叠为常量 `0x7`，直接通过 `movq $0x7, 0x38(%rbp)` 写回 `t2` 槽位。
- **调用 C helper 必须遵守 System V AMD64 调用约定**：`call helper_csrr` 之后，所有 caller-saved 宿主机寄存器都会失效。由于这些宿主机寄存器暂存的是 TCG 临时变量乃至 guest 寄存器的最新值，发起 `call` 之前必须全部刷回 `env` 中的 `gpr` 槽位；同样，因为 TCG 采用块内局部寄存器分配，TB 退出前也要将活跃状态写回宿主内存，这也是纯软件翻译在多数负载上吞吐远低于原生执行的重要原因。
- **块首的 `mov/jl` 是异步退出检查**：`mov -0x10(%rbp), %ebx` 与 `jl tb_exit` 与 guest 语义无关，它负责检查外部中断或 `cpu_exit` 请求，是 QEMU 打断长运行翻译块的例行开销。

![TB1 三层对照：三条算术指令与一次 CSR 读](assets/virtualization-from-tcg-to-nested/slide-07.webp)

### TB2 拆解：地址折叠、软件访存与异常退出

TB2 承接 `0x100f4` 之后的 6 条指令，完整展示了地址计算、内存加载与系统调用退出三条路径：

- **PC 相对地址在翻译期直接折叠为常量**：`auipc t3, 1` 与 `addi t3, t3, 24`（即 `la` 伪指令展开）因为翻译器已知当前 PC，被直接合并成常量 `0x1110c`，一条 `movq $0x1110c, 0xe0(%rbp)` 即可写入 `t3` 槽位。
- **访存路径在 user 模式与全系统模式间差异显著**：`lw t4, 0(t3)` 被转译为 `qemu_ld_i64`。在 `qemu-user` 模式下，guest 地址空间直接映射到 QEMU 进程地址空间，宿主机侧仅凭一条带符号扩展的 `movslq (%rbx), %rbx` 就能完成加载；若切换到全系统模式（`qemu-system`），则必须先比对软件 TLB 的 tag，命中时直访宿主机内存，未命中则转入软件 MMU helper 逐级遍历 guest 页表。
- **系统调用通过 noreturn helper 交回主循环**：最后一条 `ecall` 被翻译为 `call raise_exception`，传入参数 `8`（U-mode `ecall` 异常号）。因为该 helper 不会返回，其后无需再生成任何收尾机器码，控制流直接回到 QEMU 主循环，由 `qemu-user` 代为执行宿主机的 `exit` 系统调用。本例中内存里存着 `42`，加上此前算出的 `7`，进程最终以退出码 `49` 结束。

![TB2 三层对照：地址计算、访存与系统调用退出](assets/virtualization-from-tcg-to-nested/slide-08.webp)

## 硬件辅助虚拟化：Armv8 与 KVM 的四维协作

纯软件翻译每条指令都要经由软件转译与模拟，无法满足 Popek 与 Goldberg 的效率要求。下面转向硬件辅助虚拟化，以 **Armv8.6-A + Linux KVM** 为例，沿着 CPU、内存、中断、设备四个维度逐一观察硬件如何接管高频路径、软件又保留了哪些职责。

### CPU 维：`vCPU` 内存对象与两条切换原语

`vCPU` 之于物理 CPU，与操作系统线程之于物理 CPU 具有完全同构的关系：二者都通过保存与恢复上下文来分时复用同一套硬件。KVM 负责调度决策，确定此刻哪个 `vCPU` 运行在哪个物理 CPU 上，具体切换只依赖两条原语——`vmentry` 与 `vmexit`。

在 KVM 中，`vCPU` 本质上是一个位于内存里的结构体对象，其架构状态存放在 `kvm_vcpu_arch.ctxt`（涵盖通用寄存器、系统寄存器、PC 与 PSTATE）。执行 `vmentry` 时，`__guest_enter` 用 `ldp` 指令将 `ctxt` 中的寄存器分批载入物理寄存器，最后执行一条 `eret`，依据 `SPSR_EL2` 与 `ELR_EL2` 切换回 EL1/EL0；自此 guest 指令直接在物理处理器上原生执行，彻底跳过软件翻译。

当 guest 遇到需要 hypervisor 介入的敏感指令、异常或中断时，触发 `vmexit`：硬件根据 `VBAR_EL2` 跳转至 `__kvm_hyp_vector`，按同步异常、IRQ、FIQ、SError 四类入口分流。同步异常入口读取 `ESR_EL2` 提取异常类别（EC），将退出码写入 `x0` 并跳转到 `__guest_exit`，把物理寄存器状态存回 `vcpu->arch.ctxt`。进入 EL2 瞬间，硬件自动保存的只有返回点（`ELR_EL2`/`SPSR_EL2`）与退出原因（`ESR_EL2`），全部通用寄存器、浮点寄存器与系统寄存器都由软件逐批搬运。物理 CPU 只是 `vCPU` 临时停靠的载体，状态本体始终留在内存中。

![硬件辅助虚拟化 CPU 维：vCPU 内存对象与 vmentry/vmexit 原语](assets/virtualization-from-tcg-to-nested/slide-09.webp)

### 内存维：两阶段地址翻译与影子页表的三次演变

在 Armv8 硬件虚拟化中，guest 的一次访存需要经过两阶段地址翻译：

- **Stage-1（guest 管理）**：通过 `TTBR0_EL1` / `TTBR1_EL1` 与 `TCR_EL1` 将 guest 虚拟地址（VA）翻译为中间物理地址（IPA，即 guest 视角下的「物理地址」）。
- **Stage-2（hypervisor 管理）**：通过 `VTTBR_EL2` 与 `VTCR_EL2` 将 IPA 翻译为真实的宿主机物理地址（PA）。

两套页表各归其主，最终访存权限取两阶段权限的交集。一个容易忽略的开销在于：guest 自己的 Stage-1 页表同样存放在 IPA 空间内，因此硬件在遍历 Stage-1 页表时，每读取一级表项都需要先过一遍 Stage-2 翻译。

回顾历史，**影子页表（Shadow Page Table）** 在内存虚拟化演进中其实经历了三次转折：早期硬件尚未提供 Stage-2（x86 上的 EPT / NPT）时，hypervisor 必须在软件中将 guest 页表与 `IPA -> PA` 映射合成一张影子页表交给硬件，运行时遍历无额外开销，代价全部落在维护阶段——guest 每次改写页表都必须陷入同步；Stage-2 进入硬件架构后，hypervisor 只需管理 `IPA -> PA` 这张表，guest 改写页表重新变回普通内存写，影子页表退出了关键路径；而当我们进入嵌套虚拟化时，L0 不得不为 L1 的 EPT 再建一份影子（`EPT02`），影子页表由此回归，只是被影子化的对象从 guest 页表换成了 L1 的 EPT。

![硬件辅助虚拟化内存维：两级地址翻译与影子页表演进](assets/virtualization-from-tcg-to-nested/slide-10.webp)

### 中断维：常规注入与 GICv4 直接投递 vLPI

Armv8 平台上的虚拟中断投递存在两条路径：

- **常规路径（经 EL2 注入）**：外设或定时器中断由硬件先路由至 EL2，KVM 查表将对应虚拟中断置为 pending 并写入 GIC 的 List register；回到 guest 后，GIC 虚拟 CPU 接口将其作为虚拟中断递交 EL1，guest 按自己的中断向量表处理。这条路径上，每次中断都伴随一次完整的 EL2 陷入与退出。
- **GICv4 直接注入路径（直达 EL1）**：对于基于消息的虚拟 LPI（vLPI），GICv4 允许 ITS 经由 `vPE table` 将 `(vINTID, vPEID)` 直接投递进目标 vPE 的 `Virtual pending table` 并直达 EL1，全程无需进入 EL2。

直接注入成立的前提是：**目标 vPE（Virtual Processing Element）此刻正驻留在当前物理 CPU 的 Redistributor 上**。在 Linux KVM 实现里，这一前提转化为清晰的三步协作：

1. **生命周期绑定**：`struct its_vpe` 直接内嵌在 `kvm_vcpu.arch.vgic_cpu.vgic_v3` 中，与 `vCPU` 一一对应，不单独分配。
2. **调度上核时建立驻留**：当 `vCPU` 被调度到某颗物理 CPU 上运行时，KVM 将该 vPE 的 pending table 与 property table 基址写入本核 Redistributor 的 `GICR_VPENDBASER` / `GICR_VPROPBASER` 并置 `Valid` 位，此后由硬件自主完成查表与直投。
3. **调度下核时撤回与门铃唤醒**：`vCPU` 离开物理 CPU 时清除 `Valid` 位收回状态；此后到达的 vLPI 由硬件记入内存里的 pending 表。如果目标 `vCPU` 正停在 `WFI` 等待状态，硬件会触发一条该 `vCPU` 专属的宿主机物理中断——**doorbell**——用来唤醒宿主机上的 `vCPU` 线程，而不会直接投递给 guest；待 `vCPU` 重新上核驻留后，硬件再将挂起的 vLPI 逐个投递。

由此可见，GICv4 省去的是驻留期间的软件介入，映射配置、驻留切换与休眠唤醒依然属于 KVM 的软件职责。

![硬件辅助虚拟化中断维：常规 EL2 注入与 GICv4 直接投递 vLPI](assets/virtualization-from-tcg-to-nested/slide-11.webp)

### 设备维：用 SMMUv3 守住 DMA 的地址边界

在设备直通（Device Passthrough）场景下，DMA 是一条彻底绕开 CPU 的高速数据通路。隐患随之而来：外设发起 DMA 时直接使用物理地址，而运行在 guest 里的驱动程序能填入 DMA 描述符的只有它自己看到的 IPA。如果不加约束，DMA 写入的 IPA 就会直接落到错误的宿主机物理内存，彻底击穿 Popek 与 Goldberg 定义的「资源控制」边界。

纯软件解法是 trap-and-emulate——VMM 拦截 guest 对外设寄存器的每一次配置，代为翻译描述符里的地址，但高频 I/O 下代价过高。硬件解法是在 I/O 总线侧引入 IOMMU，在 Armv8 架构下即 **SMMUv3**。

```python
# Software setup (VFIO): pin guest memory into the device DMA domain
def arm_smmu_attach_and_map(master, dom, iova, pa, prot):
    ste = stream_table[master.streamid]
    ste.config = S2_TRANS            # Stage-2 translation only
    ste.s2vmid = dom.s2_cfg.vmid     # owning VM identifier
    ste.s2ttb  = dom.pgtbl_ops.vttbr # Stage-2 page table base
    dom.pgtbl_ops.map_pages(iova, pa, prot)

# Hardware runtime: SMMU walks Stage-2 without software intervention
def smmu_translate_dma(streamid, addr):
    ste = stream_table[streamid]
    pa = walk(ste.s2ttb, addr)       # IPA -> PA
    check_permission(ste, pa)        # out-of-domain access raises translation fault
```

外设发出的每次 DMA 事务都携带唯一的 `StreamID`。SMMUv3 用 `StreamID` 索引流表找到对应的 `Stream Table Entry (STE)`，通过其中的 `Config` 开关决定启用哪些阶段的翻译，并读取 `S2TTB`（Stage-2 页表基址）将设备发出的 IPA 翻译为真实的 PA（若需支持设备侧两级翻译，`S1ContextPtr` 则指向包含 `TTB0/1`、`ASID` 与 `MAIR` 的上下文描述符 CD，`SubstreamID/PASID` 仅影响 Stage-1 选择）。

举个具体例子：一块直通网卡的 `StreamID = 0x10`、归属 `s2vmid = 7`，映射关系为 `IPA 0x4000_0000 -> PA 0x1_2000_0000`。当 guest 驱动往描述符里填入 `0x4000_1000` 时，SMMUv3 自动将其翻译到 `0x1_2000_1000`；一旦 guest 试图填写域外地址，硬件直接拦截并抛出 translation fault，确保 DMA 无法越界。

![硬件辅助虚拟化设备维：SMMUv3 与 DMA 地址边界](assets/virtualization-from-tcg-to-nested/slide-12.webp)

### 四维总结：硬件提供机制，软件掌握管理

把软件翻译与硬件辅助按四个维度并列对比，能清楚看到软硬件协作的分工边界：

| 维度 | QEMU 纯软件路线（CPU 维展开） | Arm + KVM 硬件辅助 | 仍然由软件承担的责任 |
| --- | --- | --- | --- |
| **CPU** | TCG 翻译为宿主代码，TB 缓存复用，敏感操作退回 helper | EL1/EL0 原生执行，EL2 通过 `HCR_EL2` 选择性陷入 | 陷入策略配置、`vCPU` 上下文保存与调度 |
| **内存** | 软件 MMU 与软件 TLB 解释 guest 页表 | Stage-1 + Stage-2 两级翻译，硬件 MMU 负责缓存与遍历 | memslot 换算、Stage-2 缺页补表、TLB 失效维护 |
| **中断** | 中断控制器模型维护 pending 状态，经架构异常投递 | GICv3 虚拟 CPU 接口；GICv4 支持 vLPI 直接注入 | 中断映射配置、vPE 驻留切换、doorbell 唤醒 |
| **设备** | `MemoryRegion` 回调响应 MMIO，后端完成 I/O 请求 | SMMUv3 约束真实 DMA；模拟、virtio 与直通并存 | 设备模型实现、复位、可迁移性与中断路由 |

硬件辅助削减的是高频执行路径上的软件介入，而决定「何时使用何种机制、怎样组织整机状态」的策略权始终掌握在软件手中。到了嵌套虚拟化阶段，这条分工会被再向上推一层。

![硬件辅助虚拟化四维协作总结：硬件给机制，软件给管理与组合](assets/virtualization-from-tcg-to-nested/slide-13.webp)

## 嵌套虚拟化（一）：Turtles 如何把多层语义做对

### 三层结构与资源归属不对称

嵌套虚拟化在云计算中有着非常现实的应用场景：云厂商在物理机上运行底层 hypervisor（**L0**），向租户提供虚拟机实例；而租户希望在云虚拟机内部继续运行自己的 hypervisor（**L1**，例如开启 KVM 的 Linux），并在其中启动二级虚拟机（**L2**，例如基于 microVM 的安全容器 Kata Containers 或操作系统内核实验环境）。

2010 年发表于 OSDI 的 **Turtles** 论文解决的核心问题是：在早期 x86 硬件只提供单层虚拟化支持（仅支持一组 host/guest 状态）的前提下，如何让未经修改的 L1 hypervisor 正确运行 L2。

嵌套虚拟化真正的难点在于**资源归属的不对称**：L1 与它管理的 L2 实际上同处于 L0 的同一个虚拟机容器内。L1 以为自己在掌控 L2，但真实硬件始终只听命于 L0——L1 为 L2 维护的控制状态（`1-2`）只存在于内存中，从未被物理处理器直接装载。因此，当 L2 发生无法处理的事件退出时，处理器会直接陷入最底层的 L0，而非相邻的 L1。

L0 在事件路径上扮演的是**归属判定者**，而非盲目的层层转发器：
- 对于外部中断、NMI 以及只有 L0 要求拦截的事件，L0 直接就地处理并恢复 L2，在 L1 看来这些事件从未发生；
- 对于归属 L1 的事件，才走 `L2 退出 -> L0 判归属 -> L1 处理 -> L0 再介入 -> L2 恢复` 这条完整链路。

为了在单层硬件上表达两层虚拟化语义，Turtles 确立了贯穿各维度的统一合成形状：**将 L1 的诉求（`VMCS12` / `EPT12`）与 L0 的约束（`VMCS01` / `EPT01`）合成为一份硬件当下可直接装载的产物（`VMCS02` / `EPT02`）**。

![嵌套虚拟化 Turtles 问题建立：三层结构与资源归属不对称](assets/virtualization-from-tcg-to-nested/slide-14.webp)

### CPU 维：三份 VMCS 分工与四条合成规则

在 x86 VT-x 下，虚拟机控制结构（VMCS）保存 guest 状态、host 状态与拦截控制字段。嵌套环境中存在三份 VMCS：
- **`VMCS01`**：L0 用来运行 L1 的真实 VMCS；
- **`VMCS12`**：L1 为 L2 准备的逻辑 VMCS，仅驻留在软件内存中，永不直接交给硬件；
- **`VMCS02`**：L0 合成并真正装载到硬件、用于运行 L2 的 VMCS。

每次合成 `VMCS02` 都遵循四条规则：

1. **`host state` 整组替换**：`VMCS02.host` 必须填写 L0 自身状态（例如 `HOST_RIP` 指向 L0 的 `vmx_vmexit`），因为 L2 退出时硬件直接返回 L0。
2. **`VMCS12.host` 抄入 `VMCS01.guest`**：硬件只提供 guest 与 host 两组槽位，没有第三组槽位用来存放「L1 作为 hypervisor 时的 host 状态」。当 L0 向 L1 注入一次来自 L2 的虚拟退出时，必须把 `VMCS12.host` 借道装入 `VMCS01.guest`，让 L1 从它自己注册的退出入口开始执行。
3. **`guest state` 大多直抄，`CR0`/`CR4` 例外**：`CR0` 与 `CR4` 受 guest/host mask 约束，`VMCS02` 写入的是 L0 与 L1 诉求合并后的有效值，而 L2 读取到的逻辑值则由 read shadow 提供。
4. **`control data` 按位或合并**：`VMCS02` 的拦截集合满足 `VMCS02 ⊇ VMCS01 ∪ VMCS12`。相对于单层虚拟化，多出来的那部分正是「L1 要求拦截而 L0 原本无需拦截」的事件——拦截集合取并集，构成了嵌套虚拟化退出次数激增的结构性来源。

```python
# How L0 handles L1's VMX instructions: two paths
# 1. State mutation: L1 --exit--> L0 --entry--> L1
def handle_vmwrite(vcpu, field, val):
    vmcs12.field = val
    nested_vmx_succeed(vcpu)    # clear CF/ZF and advance L1 GUEST_RIP

# 2. World switch: L1 --exit--> L0 --entry--> L2
def handle_vmlaunch(vcpu):
    prepare_vmcs02(vcpu, vmcs12) # synthesize VMCS02 from VMCS01 + VMCS12
    vmx_vcpu_run(vcpu)           # enter L2 directly instead of returning to L1
```

由于 L1 自身运行在非根模式下，其执行的每一条 VMX 指令（如 `vmread`/`vmwrite`/`vmlaunch`/`vmresume`，对应独立的退出原因号，例如 `VMLAUNCH = 20`、`VMRESUME = 24`）都会陷入 L0，由 KVM 按号分派到对应的 `handle_*` 处理函数。这里需要区分一个容易混淆的术语：Turtles 论文中提到的「VMCS shadowing」指 L0 在软件中影子维护 `VMCS12`，与后来 Intel Haswell 推出的同名硬件特性属于两回事。

![Turtles CPU 维：三份 VMCS 的分工与四条合成规则](assets/virtualization-from-tcg-to-nested/slide-15.webp)

### 内存维：三层地址折叠与多维分页

嵌套虚拟化在内存维面临三层地址空间转换：L2 虚拟地址 → L2 物理地址（L2 页表）→ L1 物理地址（`EPT12`）→ 真实机器地址（`EPT01`）。硬件 MMU 一次最多只走两级（一张 guest 页表加一张 EPT），多出来的那一层必须被压缩折叠。

Turtles 论文讨论了三种嵌套 MMU 模型：影子页表叠影子页表、影子页表叠在 EPT 上，以及性能最优的**多维分页（Multi-Dimensional Paging，即 EPT on EPT）**。前两种模型中 L1 使用影子页表运行 L2，导致 L2 的每次页表写与缺页都要经过 L0 转发给 L1；而在 EPT on EPT 模型下，L0 采取三步策略：

1. **能力虚拟化**：L0 向 L1 暴露虚拟的 EPT 能力，L1 以为硬件支持 EPT，从而为 L2 构建 `EPT12`。
2. **两表折叠**：硬件一次只能装载一张 EPT，L0 将 `EPT12` 与自己的 `EPT01` 按需折叠为一张 `EPT02`（`L2 GPA -> 机器 PA`）交给硬件，使硬件依然只走「L2 页表 + `EPT02`」两级。
3. **缺项分流**：`EPT02` 按需建立。当 L2 访问某页触发 `EPT02` 缺项退出到 L0 时，L0 检查 `EPT12`：若 `EPT12` 已有映射，L0 直接拼接 `EPT01` 补齐 `EPT02` 并恢复 L2；若 `EPT12` 也缺项，说明 L1 尚未为 L2 分配该页，L0 只能将此次 EPT fault 注入 L1 处理。

折出来的 `EPT02` 本质上又回到了影子页表的形态——硬件有了 EPT 之后，嵌套虚拟化把被影子化的对象从普通页表换成了 L1 的 `EPT12`。

![Turtles 内存维：三层地址压进硬件能走的两层](assets/virtualization-from-tcg-to-nested/slide-16.webp)

### 滞后副本的代价：为什么一次缺页要退两次

当 `EPT12` 与 `EPT02` 同时缺项时，这种按需折叠会带来惊人的切换放大。下图摘自 HyperTurtle 论文对普通嵌套缺页流程的拆解，完整走完一次按需分配需要 **9 个步骤、6 次 world-switch**（非嵌套下只需 2 次）：

```python
# P = L2 GPA, M = L1 GPA, H = host machine address
# EPT12: P -> M, EPT01: M -> H, EPT02: P -> H (loaded by L0, built on demand)
def on_ept02_miss(P):                # (1) L2 accesses P and misses in EPT02
    m = ept12_lookup(P)              # (2) L0 checks blueprint EPT12
    if not m.present:
        inject_ept_fault_to_l1(P)    # (3) belongs to L1 -> inject fault
        resume_l1()                  # (4)(5)(6) L1 builds EPT12, vmresumes via L0 to L2
        return                       # (7) L2 retries P -> misses in EPT02 AGAIN!
    m = ept12_lookup(P)              # (8) L0 re-reads EPT12
    fill_ept02(P, ept01(m))          # (8) compose with EPT01 and fill EPT02
    resume_l2()                      # (9) resume L2; access finally succeeds
```

问题恰好出在第 4 步与第 7 步之间：第 4 步 L1 已经为这页分配了物理帧并写好了 `EPT12`，随后执行 `vmresume` 经由 L0 切回 L2；但对 L0 而言，`EPT02` 是一份按需同步的**滞后副本**，此时第 8 步尚未发生。于是第 7 步 L2 重新执行同一条访存指令时，会立刻再次触发 `EPT02` 缺项退回 L0，让 L2 白跑了一趟，直到第 8 步 L0 重查 `EPT12` 并补齐 `EPT02`，第 9 步访存才最终完成。

![Turtles 影子页表代价：一次缺页经历九步与六次 world-switch](assets/virtualization-from-tcg-to-nested/slide-17.webp)

### 架构边界：硬件副本如何移走高频陷入

除了内存缺页，L1 读写 VMCS 字段也会造成巨大的陷入放大——仅仅修改 8 字节字段，在纯软件陷入模拟下就需要付出完整的上下文保存与恢复代价。这引出了一个关键边界洞察：**决定一条指令是否退出的，是这条指令的效果落在哪里，而非贴在它身上的「敏感」标签**。

trap-and-emulate 下 L1 执行 `vmread`/`vmwrite` 必然陷入，根因在于处理器手里没有一份替 L1 承接访问的隔离副本；一旦硬件提供了一份 L0 仍能约束的副本，同一条指令就能原地执行：

- **x86 侧（Intel Haswell VMCS shadowing）**：L0 在 `VMCS01` 的 `link pointer` 中填入一块 `shadow VMCS`，并配置两张各 4 KB 的 `VMREAD`/`VMWRITE` 位图，每个字段占一位；位为 0 的字段直接读写影子副本而不退出。Linux KVM 在 `vmcs_shadow_fields.h` 中筛选了 24 项可写字段与 12 项只读字段，影子中的修改由 `copy_shadow_to_vmcs12()` 在 L1 进入 L2、`vmclear`/`vmxoff` 与导出嵌套状态三个时机拷回。
- **Arm 侧（`FEAT_NV` / `FEAT_NV2`）**：Armv8.3 的 `FEAT_NV` 使 EL1 访问 EL2 系统寄存器时由未定义指令异常改为陷入 EL2；Armv8.4 的 `FEAT_NV2` 更进一步，当 `HCR_EL2.NV=1` 且 `NV2=1` 时，硬件直接把 EL1 对 EL2 系统寄存器的访问改写为对 `VNCR_EL2` 所指内存页的普通 `load`/`store` 访存，内存页仍由 L0 掌控，同步与失效由软件维护。

两种架构在指令语义、状态组织与失效规则上各不相同，不宜视作同构设计，但它们共享同一条底层逻辑：只要硬件能提供 L0 可控的副本，高频退出就能从关键路径上移开，代价随之转化为副本一致性维护——至于 `VMEntry`/`VMExit`、TLB 失效与中断投递，依然必须回到 L0。

![嵌套虚拟化边界：x86 VMCS shadowing 与 Arm FEAT_NV/NV2](assets/virtualization-from-tcg-to-nested/slide-18.webp)

## 嵌套虚拟化（二）：HyperTurtle 的跨层优化

### 用受验证的 eBPF hyperupcall 改换处理位置

硬件副本解决了 L1 访问控制结构的陷入问题，却没解决刚才那 9 步、6 次切换的嵌套 EPT fault。在计算机系统里，每当直接映射过于复杂，我们习惯增加一层抽象；但每增加一层抽象，穿越接口边界就会带来模式切换、状态翻译与事件转发的开销。**HyperTurtle**（发表于 USENIX ATC 2025）提供了一种经典的跨层优化思路：保留 L0/L1/L2 这套分层抽象，让高频热路径不必每次都真正穿越它。

普通嵌套下，L2 发生 `EPT12` 缺页必须走 `L2 -> L0 -> L1 -> L0 -> L2`（外加前述滞后同步）跨越多道边界；HyperTurtle 则选择**改换处理位置**——L1 事先将缺页处理逻辑写成受限的 eBPF 程序（论文称为 **hyperupcall**），提交给 L0 经过 eBPF verifier 验证后，直接挂载到 L0 的 EPT fault 事件处理路径上。

事件发生时，L0 直接在本地调用这段 eBPF 程序替 L1 补齐 `EPT12`，省去唤起 L1 的跨层往返，随后由 L0 紧接着合成 `EPT02` 并恢复 L2。策略定义权依然握在 L1 手中（程序由 L1 编写），资源边界与安全隔离依然握在 L0 手中（受 verifier 与受限 helper 接口约束），付出的代价则从跨层往返转移为共享状态的一致性维护。

![HyperTurtle 总览：同样一次 EPT fault，转给 L1 还是在 L0 就地处理](assets/virtualization-from-tcg-to-nested/slide-19.webp)

### 快路径机制：就地补齐 `EPT12` 与四项回退条件

在 L2 启动前，L1 只需导出一个 eBPF hook 交给 L0。需要注意，这段 eBPF 程序的职责仅限于替 L1 填写 `EPT12` 蓝本，它绝不直接碰触 `EPT02`——`EPT02` 的合成与装载仍由 L0 照旧完成。省掉的仅仅是切换进出 L1 的跨层往返（以及随之消除的第 7 步二次缺页），`EPT12` 构建与 `EPT02` 同步一项未少。

```python
def hyperupcall_ept_fault(P, access):
    if not try_lock(shared): return FALLBACK
    if fault_log01.is_full(): return FALLBACK
    V = qemu_va_for(P)                        # translate L2 GPA via memslot
    M = walk_qemu_page_table(shared_cr3, V)   # walk L1 QEMU's process page table
    if M is not None:                         # reuse existing frame
        ept12_install(P, M, access)
        fault_log01.append(P)
        return SUCCESS
    if fault_log10.contains(P):               # L1 is concurrently handling P
        return FALLBACK
    M = frame_pool.pop()                      # take pre-allocated frame from L1 pool
    if M is None: return FALLBACK
    ept12_install(P, M, access)
    fault_log01.append(P)
    return SUCCESS
```

这段逻辑为 L2 缺页寻找 L1 物理帧 `M` 有两个来源：
1. **复用 QEMU 进程页表**：在 L1 里，QEMU 是普通用户态进程，L2 内存对应其 `mmap` 的虚拟地址区间，由 memslot 决定固定换算关系。程序将 L2 物理地址 `P` 换算为 QEMU 虚拟地址 `V`，查询 QEMU 的普通进程页表（而非 EPT），若已有帧则直接复用并写入 `EPT12`。
2. **从预分配帧池取帧**：由于 eBPF 环境不适合执行复杂的内核内存分配，L1 会提前异步填充一个空白物理帧池 `frame_pool`。若 QEMU 页表尚未分配，直接从帧池弹出空闲帧写入 `EPT12`。

两种成功路径都会把 `P` 记录进 `fault_log01` 并返回 `SUCCESS`，随后 L0 立即补好 `EPT02` 放行 L2。同时，HyperTurtle 设定了**四条明确的 `FALLBACK` 条件**：获取共享锁失败、日志已满、帧池耗尽、或 L1 正在并发处理同一页。遇到任意一种边界情形，一律不在 L0 内勉强推进，直接原路回退给 L1 慢路径。清晰完备的回退保障，是它敢在 L0 就地执行的前提。

![HyperTurtle 快路径机制：把进 L1 补蓝本换成在 L0 就地补齐](assets/virtualization-from-tcg-to-nested/slide-20.webp)

### 事后补偿：双向日志、共享锁与实测边界

快路径让 L2 立刻继续运行，但也留下了状态差：尤其是从 `frame_pool` 取帧补齐 `EPT12` 时，L1 中 QEMU 自己的进程页表并不知道这一映射已经建立。HyperTurtle 将「让 L2 立刻继续跑」与「把变化同步回 L1」拆为两个阶段，依靠**两份反向环形日志与一把共享锁**维持最终一致：

```python
# 1. Deferred consumption: runs when L1 is next entered for another vm-exit
def l1_on_next_vmexit():
    for P in fault_log01.drain():
        V = qemu_va_for_l2_pa(P)
        fault_qemu_va(V)              # proactively populate QEMU's page table

# 2. Concurrent L1 page fault on shared guest memory
def wrapped_shmem_fault(P):
    lock(shared_ept_lock)
    if ept12_lookup(P).present:
        map_to_l1(P)                  # reuse mapping created by hyperupcall
    original_handler()
    fault_log10.append(P)             # signal L0: L1 is handling P
    unlock(shared_ept_lock)
```

- **`fault_log01`（L0 → L1）**：记录 hyperupcall 补过哪些页。下一次因为其他原因发生 vm-exit 进入 L1 时，L1 一次性排空环形日志，将对应的 QEMU 虚拟地址主动触发缺页补进页表。
- **`fault_log10`（L1 → L0）**：方向相反，用于应对并发冲突。当 L1 中的 QEMU 或 `virtiofsd` 自身先访问到尚未映射的共享内存页时，包装后的 `wrapped_shmem_fault` 获取共享锁，优先检查并复用 `EPT12` 已有映射，同时把 `P` 记入 `fault_log10`，通知 L0 的 hyperupcall 遇到该页直接回退，避免双边竞争。

论文在 Kata Containers 虚拟机中测试 1 GiB 内存按需映射时报告：相对普通嵌套，EPT fault 平均延迟改善约 **5.25 倍**，P99 延迟改善约 **4.76 倍**；Kata 服务启动时间在 4 KiB 页配置下平均缩短 **27%**，在 2 MiB 大页配置下缩短 **8%**。需要客观看到这些数字的适用边界：它们针对的是缺页热路径与冷启动场景，且当前原型依赖 shmem 文件后备的 guest 内存，快路径尚不支持大页分配，EPT hook 为全局挂载（目前仅支持单个 L1 内的单个 L2）。在更复杂的生产评测中，还需要持续观察回退率、共享锁竞争与日志占用，验证省下的跨层切换没有被一致性维护重新吞噬。

![HyperTurtle L1 事后补偿：双向日志与共享锁维护一致性](assets/virtualization-from-tcg-to-nested/slide-21.webp)

## 核心判断与抽象权衡

把软件翻译、硬件辅助与两代嵌套虚拟化放在同一条线索里回看，可以收束出三点核心判断：

1. **四个维度必须协同工作**：CPU、内存、中断与设备共同构成同一台机器的执行、地址、异步事件与数据通路。地址转换决定访存与 DMA 能否落入合法内存，中断投递依赖 `vCPU` 上下文与设备后端，I/O 完成又会回到中断通路，孤立看待任何一维都无法解释整机为何能正确运转。
2. **硬件负责削减高频路径上的软件介入，策略与语义始终留在软件**：Stage-2 把地址遍历下放给 MMU，但内存后备与缺页填充仍在 KVM；GICv4 只对驻留中的 vPE 直接投递 vLPI；SMMUv3 守住 DMA 边界，却不会替你实现设备模型与热迁移。
3. **嵌套虚拟化先做对、再降本，顺序不可颠倒**：Turtles 先将下层资源边界与上层管理策略组合正确，代价是跨层往返与逐级放大；HyperTurtle 再针对能够安全下放且一致性成本可控的热路径做跨层压缩。

比较三种实现，最本质的差异在于**执行、状态与策略分别安放在哪里**：软件虚拟化将三者统一收进宿主机进程内；硬件辅助下放高频执行机制并保留软件管理；嵌套虚拟化则在资源边界与上层策略之间重新切分处理位置。值得注意的是，像 HyperTurtle 这样的跨层优化要求 L1 主动向 L0 导出逻辑并协同维护日志，这意味着 L1 明确感知到自己正运行在虚拟机之内——为了换取关键路径性能，它在一定程度上主动偏离了 Popek 与 Goldberg 最初提出的严格等价性假设。整个虚拟化技术的演进史，正是在减少跨层代价与守住控制边界之间不断寻找平衡的历史。

![核心结论：三点判断与抽象权衡](assets/virtualization-from-tcg-to-nested/slide-22.webp)

## 现场问答

**Q1：既然云厂商已经通过 L0 分配了虚拟机给租户，为什么还需要在虚拟机内部再嵌套运行一层虚拟机？**

**答**：云厂商为了把单台物理机的硬件资源切分售卖给多个租户，默认交付的是虚拟机（L1）而非裸金属物理机。但租户拿到这台云主机后，自身业务依然可能有运行虚拟机的需求——例如在云虚拟机里部署基于独立微虚拟机的安全容器（如 Kata Containers），或者在隔离沙箱里跑需要内核虚拟化能力的测试环境，这时自然就形成了「云厂商 L0 → 租户虚拟化层 L1 → 租户业务虚拟机 L2」的三层嵌套结构。

**Q2：嵌套虚拟化在实际业务与日常开发中的主要价值和应用场景体现在哪些方面？**

**答**：主要有两类典型场景。第一类是**生产环境中的强隔离安全容器**：相比共享宿主机内核、仅靠 Linux 命名空间与 cgroups 隔离的传统 Docker 容器，在 Kubernetes 集群中借助 Kata Containers（或 runV 等基于虚拟机的容器运行时）为每个 Pod 提供独立内核与硬件级边界，在公有云虚拟机之上部署时就需要嵌套虚拟化支持。第二类是**开发与实验环境隔离**：例如我自己在一台宿主机（L0 运行 Arch Linux）里启动了一台日常开发虚拟机（L1 运行 Ubuntu），并在其中让开发者或自动化 Agent 拉起 QEMU 进行操作系统内核实验（形成 L2），既保持了工作环境的整洁，又能防止内核实验破坏外层开发机。

## 相关资源

![主要文献与源码出处](assets/virtualization-from-tcg-to-nested/slide-23.webp)

- **在线演示幻灯片**：[《虚拟化技术：从软件翻译到嵌套组合》在线幻灯片](https://virtualization.kingfiox.work/)
- **核心论文**：
  - Gerald J. Popek & Robert P. Goldberg (1974), [Formal Requirements for Virtualizable Third Generation Architectures](https://doi.org/10.1145/361011.361073), *Communications of the ACM*, 17(7): 412–421
  - Fabrice Bellard (2005), [QEMU, a Fast and Portable Dynamic Translator](https://www.usenix.org/legacy/events/usenix05/tech/freenix/bellard.html), *USENIX ATC (FREENIX)*: 41–46
  - Muli Ben-Yehuda et al. (2010), [The Turtles Project: Design and Implementation of Nested Virtualization](https://www.usenix.org/conference/osdi10/turtles-project-design-and-implementation-nested-virtualization), *USENIX OSDI '10*
  - Christoffer Dall & Jason Nieh (2014), [KVM/ARM: The Design and Implementation of the Linux ARM Hypervisor](https://doi.org/10.1145/2541940.2541946), *ASPLOS '14*: 333–348
  - Ori Ben Zur et al. (2025), [Accelerating Nested Virtualization with HyperTurtle](https://www.usenix.org/conference/atc25/presentation/zur), *USENIX ATC '25*: 987–1002
- **架构规范与参考源码**：
  - [Arm Architecture Reference Manual for A-profile architecture (DDI 0487)](https://developer.arm.com/documentation/ddi0487/latest)
  - [Arm Generic Interrupt Controller Architecture Specification (IHI 0069)](https://developer.arm.com/documentation/ihi0069/latest)
  - [Arm System Memory Management Unit Architecture Specification (IHI 0070)](https://developer.arm.com/documentation/ihi0070/latest)
  - QEMU `accel/tcg` 与 Linux `arch/arm64/kvm`、`arch/x86/kvm/vmx`、`drivers/iommu` 源码目录
