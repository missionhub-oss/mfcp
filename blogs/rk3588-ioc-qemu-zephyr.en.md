---
title: "RK3588 Pin Multiplexing in Practice: Zephyr Pinctrl Driver and QEMU Pinmux Modeling"
summary: "Traces RK3588 pin multiplexing end to end using ROCK 5B header pins 8 (GPIO0_B5) and 10 (GPIO0_B6) for UART2, covering two-stage IOC registers, HIWORD write masks, Zephyr static devicetree pinctrl expansion, QEMU QOM/qdev dynamic routing and board wiring, upstream review lessons, and AI agent collaboration."
date: "2026-12-03"
published_at: "2026-12-03"
author: "Yapeng Wang"
tags: ["Zephyr", "QEMU", "RK3588", "Pinctrl", "MFCP"]
cover: "assets/rk3588-ioc-qemu-zephyr/slide-01.webp"
cover_alt: "RK3588 Pin Multiplexing: Zephyr Pinctrl Driver and QEMU Pinmux Modeling title slide"
video_url: "https://www.bilibili.com/video/BV1j6kWzHETQ/"
slides_path: "slides/rk3588-ioc-qemu-zephyr-2026-12-03.pptx"
---

> This post is adapted from my December 3, 2026 talk at the MFCP Open-Source Practice Sharing session, *RK3588 Pin Multiplexing: Zephyr Pinctrl Driver and QEMU Pinmux Modeling*.

I am Yapeng Wang (`yydawx`) from North University of China. Before joining MFCP, I contributed mainly to embedded Linux projects in the openEuler community, and then moved into low-level Zephyr and QEMU development. Over the past two weeks, I intentionally picked two complementary tasks around the exact same hardware subsystem: implementing the RK3588 `pinctrl` driver upstream in Zephyr ([zephyrproject-rtos/zephyr#125901](https://github.com/zephyrproject-rtos/zephyr/pull/125901)) and modeling the RK3588 IOC pin-multiplexing block and Radxa ROCK 5B header wiring in QEMU ([processmission/qemu#59](https://github.com/processmission/qemu/pull/59)).

![RK3588 Pin Multiplexing: Zephyr Pinctrl Driver and QEMU Pinmux Modeling title slide](assets/rk3588-ioc-qemu-zephyr/slide-01.webp)

Working on both sides at once creates a tight feedback loop. On the QEMU side, you focus on how register updates and peripheral outputs propagate onto a physical header pin. On the Zephyr side, you focus on turning board devicetree declarations into exact register writes through the RTOS framework. Building both ends together gave me a much deeper picture of the path from silicon registers up to OS drivers.

## From Header Pin to SoC: RK3588 Pinmux and IOC Registers

When reading an embedded SoC manual, you will notice that a single physical pin often lists a whole menu of selectable functions—general-purpose GPIO, UART, PWM, I2C, and more—though only one can be active at a time. Take pin 8 on the Radxa ROCK 5B 40-pin header: the PCB trace is hardwired to the RK3588 `GPIO0_B5` pad. Configured as GPIO, software controls an external module's enable line; switched to `UART2 TX`, bytes written to the UART transmit register leave through the very same pin to the external module's RX. Pin multiplexing (Pinmux / IOMUX) simply chooses which internal signal path connects to a shared pad.

![A single header pin can carry either a GPIO level or a UART signal](assets/rk3588-ioc-qemu-zephyr/slide-02.webp)

Looking at full UART2 communication under the `M0` routing option, TX and RX each occupy their own pad: `UART2 TX` travels through `GPIO0_B5` and header pin 8 into the external module's RX, while the external module's TX enters header pin 10, passes through `GPIO0_B6`, and reaches `UART2 RX`. The board devicetree declares the selected routing, and the Zephyr pinctrl driver writes those settings into the RK3588 I/O Controller (IOC).

![UART2 TX and RX each occupy a dedicated pad](assets/rk3588-ioc-qemu-zephyr/slide-03.webp)

RK3588 splits its IOC registers across eight address windows starting at `0xFD5F0000` (mapped as a 64 KiB region in Zephyr). Every IOC access combines three pieces: the IOC base address, the window offset, and the register offset inside that window.

| Window | Window Offset | `GPIO0_B5` Register Offset | Physical Address | Purpose |
| --- | --- | --- | --- | --- |
| `PMU2_IOC` | `0x4000` | `0x00` | `0xFD5F4000` | Stage-1 mux selector for `GPIO0_B5` |
| `BUS_IOC` | `0x8000` | `0x0C` | `0xFD5F800C` | Stage-2 mux selector for `GPIO0_B5` |

![Computing an IOC register address from base, window, and register offsets](assets/rk3588-ioc-qemu-zephyr/slide-04.webp)

Pin configuration involves more than picking a function code. Switching between GPIO, I2C, PWM, and UART also changes the pad's electrical properties:

- **Pin Selector**: selects which internal peripheral signal connects to the pad.
- **PULL**: configures internal weak pull-up or pull-down resistors when nobody drives the line.
- **IE / SMT**: `IE` enables the input path and `SMT` enables Schmitt-trigger hysteresis; switching header pin 10 to `UART2 RX` still requires enabling `IE` before external levels can enter the receiver.
- **DRIVE / PDIS**: `DRIVE` sets output drive strength, and `PDIS` suppresses weak internal pulls when output is enabled.

![Pin selector and electrical configuration fields in IOC](assets/rk3588-ioc-qemu-zephyr/slide-05.webp)

RK3588 adds another twist: **two-stage pin multiplexing**. For `GPIO0_B5` (pad 13), you cannot always write a single register and stop. Stage 1 lives in `PMU2_IOC` at `0xFD5F4000[7:4]`: writing `0` selects GPIO, while writing `8` hands selection over to `BUS_IOC`. Once stage 1 is `8`, stage 2 in `BUS_IOC` at `0xFD5F800C[7:4]` picks the final function—`9` for `I2C1 SCL`, or `10` (`0xA`) for `UART2 TX`. Combining the TRM register tables with the ROCK 5B schematic gives the complete hardware specification.

![Two-stage IOMUX selection for GPIO0_B5](assets/rk3588-ioc-qemu-zephyr/slide-06.webp)

## Zephyr Pinctrl Driver: From Devicetree to HIWORD Writes

Writing hardcoded values to a couple of registers is easy; integrating cleanly into Zephyr's `pinctrl` subsystem is where the real design work sits. Without `pinctrl`, Zephyr would be stuck with whatever pin configuration the bootloader left behind. With `pinctrl` in place, configuration flows across three layers:

1. **Devicetree (data description)**: the board DTS specifies which pads UART2 TX/RX use along with pull-ups and input enable flags.
2. **Build time (translation)**: `PINCTRL_DT_DEFINE()` expands devicetree references into static C pin arrays, one element per pad.
3. **Runtime (execution and consumer)**: the UART driver applies its `default` state, the pinctrl core locates the static array, and the RK3588 backend maps each entry to exact registers and bitfields.

![How Zephyr turns board devicetree declarations into IOC register writes](assets/rk3588-ioc-qemu-zephyr/slide-07.webp)

In the data layer, `dts/arm64/rockchip/rk3588-pinctrl.dtsi` defines the IOC controller node starting at `0xFD5F0000` (64 KiB, disabled by default at the SoC level), while `dts/bindings/pinctrl/rockchip,rk3588-pinctrl.yaml` declares the nested state and group bindings. In `include/zephyr/dt-bindings/pinctrl/rockchip-rk3588.h`, DTS and C share a compact `pinmux` cell encoding: `bank` in `[11:9]`, `pin` in `[8:4]`, and `function` in `[3:0]`.

![IOC devicetree node, binding schema, and pinmux cell layout](assets/rk3588-ioc-qemu-zephyr/slide-08.webp)

In `boards/radxa/rock_5b/rock_5b-pinctrl.dtsi`, `&uart2` attaches `pinctrl-0 = <&uart2_default>` with `pinctrl-names = "default"`. Inside `uart2_default`, pins are split into `group1` (TX) and `group2` (RX) because every pin inside a group shares the same electrical properties. UART2 TX and RX have different electrical needs (RX adds `bias-pull-up` and `input-enable`), whereas four SPI pins with identical electrical settings can sit together in a single group.

![UART2 node referencing a complete pinctrl state with TX and RX groups](assets/rk3588-ioc-qemu-zephyr/slide-09.webp)

At build time, `soc/rockchip/rk35/rk3588/pinctrl_soc.h` expands the devicetree state through three nested macro levels: first iterating over every phandle in `pinctrl-0` (`DT_FOREACH_PROP_ELEM_VARGS`), then iterating over every child group node (`DT_FOREACH_CHILD_VARGS`), and finally iterating over every `pinmux` cell inside each group (`DT_FOREACH_PROP_ELEM`) to emit one `pinctrl_soc_pin_t` entry per pin. The UART2 example expands to two records—one for TX and one for RX.

![Three-level macro traversal across state phandles, groups, and pinmux cells](assets/rk3588-ioc-qemu-zephyr/slide-10.webp)

Tracing one concrete value makes the encoding clear: `UART2_TX_M0` uses `GPIO0_B5` (`bank = 0`, in-bank `pin = 8 + 5 = 13`, `function = 10`). At build time this packs into `(13 << 4) | 10 = 0xDA` (`218`), which you can inspect directly in `devicetree_generated.h`. The SoC macro unpacks `0xDA` back into `pin = 13` and `function = 10`, combines it with `group1`'s electrical attributes, and hands the record to the backend.

![Unpacking UART2 TX cell 0xDA into driver parameters](assets/rk3588-ioc-qemu-zephyr/slide-11.webp)

In `drivers/pinctrl/pinctrl_rockchip.c`, the backend validates each pin record first via `validate_pin()` to reject reserved pads, invalid functions, or conflicting flags. It then selects the range table for each attribute—`drive_ranges` for drive strength, `pull_ranges` for bias—and calls `find_range()` to find the largest starting pin index not exceeding the target pin. For pad 13's drive strength, that matches start index `12`, pointing straight to `PMU2_IOC + 0x14`.

![Backend table lookup from a single pin record to register fields](assets/rk3588-ioc-qemu-zephyr/slide-12.webp)

At runtime, `pinctrl_apply_state()` looks up the static pin array for the requested state and passes it to `pinctrl_configure_pins()`, which iterates sequentially over each element and stops immediately on the first error.

```c
for (uint8_t i = 0U; (i < pin_cnt) && (ret == 0); i++) {
	ret = rk3588_pinctrl_configure_pin(&pins[i], (uintptr_t)rk3588_ioc_base);
}
return ret;
```

![Runtime loop applying the generated pin array in the RK3588 backend](assets/rk3588-ioc-qemu-zephyr/slide-13.webp)

Drive strength hides an easy hardware pitfall: **the same 25 Ω setting encodes differently on different pads**. First `drive_width` determines the field width from the bank and pin index (pad 13 in bank 0 uses a 3-bit field); then `drive_code` looks up the hardware code in the matching table—25 Ω encodes as `5` in the 3-bit table and `3` in the 2-bit table, and the hardware ohm ordering is non-monotonic. Finally, the slot index places pad 13 at bit 4, targeting bits `[6:4]`.

![Why 25 Ω encodes differently across 2-bit and 3-bit drive-strength fields](assets/rk3588-ioc-qemu-zephyr/slide-14.webp)

Register writes must also respect RK3588's **HIWORD write-enable mechanism**. Instead of plain 32-bit writes, the upper 16 bits act as a per-bit write-enable mask for the lower 16 data bits: only bits whose corresponding mask bit is `1` are updated (including clearing a bit to `0`), providing atomic bitfield updates without clobbering neighboring fields.

For `GPIO0_B5` (`[7:4]`), the mask is `0xF << 4 = 0x00F0`:

- Write `0x00F00080` to `PMU2_IOC` (`0xFD5F4000`) to select stage-1 value `8`;
- Write `0x00F000A0` to `BUS_IOC` (`0xFD5F800C`) to select stage-2 value `0xA` while leaving every other bit untouched.

![HIWORD write-enable mask updating only the target bitfield](assets/rk3588-ioc-qemu-zephyr/slide-15.webp)

On the consumer side, `drivers/serial/uart_ns16550.c` stays completely chip-agnostic. Its instantiation macro wires the generated pinctrl config into `pincfg`, and initialization simply calls `pinctrl_apply_state(pincfg, PINCTRL_STATE_DEFAULT)` to push the whole configuration into the IOC.

![NS16550 UART driver applying its default pinctrl state at init](assets/rk3588-ioc-qemu-zephyr/slide-16.webp)

## QEMU Hardware Modeling: QOM, IOC Routing, and Board Pins

Flipping over to QEMU (`hw/misc/rk3588_ioc.c` and `hw/arm/rock-5b-pinmux.c`), the modeling goal is clear: intercept every guest access to the IOC register windows and propagate pin-routing and level changes all the way to the virtual board header.

First, the IOC device registers with QOM (QEMU Object Model) as a `TYPE_SYS_BUS_DEVICE` subclass via `TypeInfo`. `RK3588IOCState` holds all simulated registers and pin states, while `rk3588_ioc_init` sets up the MMIO regions and named signal endpoints.

```c
static const TypeInfo rk3588_ioc_info = {
	.name = TYPE_RK3588_IOC,
	.parent = TYPE_SYS_BUS_DEVICE,
	.instance_size = sizeof(RK3588IOCState),
	.instance_init = rk3588_ioc_init,
	.class_init = rk3588_ioc_class_init,
};
```

![Registering the RK3588 IOC device in QEMU using QOM](assets/rk3588-ioc-qemu-zephyr/slide-17.webp)

During machine assembly, the SoC creates the IOC via `qdev_new()`. Each IOC window calls `memory_region_init_io()` with shared read/write callbacks and a window-specific context struct as `opaque`, then exposes and maps the regions with `sysbus_init_mmio()` and `sysbus_mmio_map()`. When Zephyr writes `0xFD5F800C`, QEMU dispatches directly to `rk3588_ioc_write()` with the `BUS_IOC` window context and offset `0x0C`, keeping two-stage decoding unambiguous.

![Connecting IOC MMIO callbacks into the guest physical address space](assets/rk3588-ioc-qemu-zephyr/slide-18.webp)

Pin-mux writes take effect immediately. Suppose pad 13 is currently routed to `I2C1 SCL` and the guest changes the `BUS_IOC` field from `9` to `10`:

1. **Write callback**: `rk3588_ioc_write()` applies the HIWORD mask (ignoring writes whose upper halfword is zero, while handling non-HIWORD registers such as `PMU1` `XIN_CON` separately). Whenever a register value changes, `update_register()` identifies the affected pads from the window and offset.
2. **Route recomputation**: `update_pin()` reads pad 13's updated two-stage IOMUX state, matches the routing table, and selects `UART2 TX`.
3. **Immediate output update**: `update_pin()` reads the cached `uart_tx_level[2]`, sets output enable to `1`, and drives both values onto pad 13 immediately.

![Recomputing pad outputs immediately after an IOMUX register write](assets/rk3588-ioc-qemu-zephyr/slide-19.webp)

One subtle conceptual point matters here: IOC does not enable or disable the underlying peripherals. Switching a pad from I2C to UART does not shut down the I2C controller—it only changes which internal wire connects to the external pad. In QEMU, this wiring uses named `qdev` GPIO lines: machine assembly obtains IOC's `uart-tx[2]` input via `qdev_get_gpio_in_named()` and connects UART2's `tx[0]` output via `qdev_connect_gpio_out_named()`. Whenever UART2 calls `qemu_set_irq()`, IOC records the new `uart_tx_level[2]` and forwards it through `update_pin()` only if pad 13 currently selects `UART2 TX`.

![Wiring named qdev signals so IOC forwards events dynamically](assets/rk3588-ioc-qemu-zephyr/slide-20.webp)

Leaving the SoC, pad 13 enters the board-level pinmux model (`rock-5b-pinmux` at `/machine/pinmux`), which hardwires IOC's `pin-out[13]` (level) and `pin-oe[13]` (output enable) to board array index `7` (physical header pin 8). Carrying both level and output enable lets the board model represent open-drain buses like I2C accurately: pulling the line low drives `level = 0, OE = 1`, while releasing the bus sets `OE = 0` so the board pull-up brings the line back high. In the input direction, the board model feeds external inputs or board pull-ups back into IOC, which routes them to GPIO or the active peripheral according to `IE` and the current mux selection.

![Propagating pad 13 signals and output enable to ROCK 5B header pin 8](assets/rk3588-ioc-qemu-zephyr/slide-21.webp)

To verify the hardware model thoroughly, reading back register values is not enough—we also need `qtest` to prove that **the old route actually disconnects** when muxing changes. In `tests/qtest/rk3588-pinmux-test.c`, the test routes header pin 10 to `UART2 RX`, switches it back to `GPIO0_B6`, and drives pin 10 low. Checking both receivers catches any lingering route: the disconnected `UART2 RX` returns to idle high, while `GPIO0_B6` observes the external `0`.

```c
set_mux(qts, RK3588_IOC_PMU2_BASE, 0x00, 8, 0);
qtest_set_irq_in(qts, "/machine/pinmux", "header-in", 9, 0);

g_assert_true(qtest_get_irq(qts, 2));
g_assert_false(qtest_readl(qts, ROCK5B_GPIO0_BASE + GPIO_EXT_PORT_L) &
	       BIT(PIN_GPIO0_B6 % 16));
```

![Verifying with qtest that the previous route disconnects cleanly](assets/rk3588-ioc-qemu-zephyr/slide-22.webp)

## Upstream Reviews, Validation, and End-to-End Debugging

Upstream review on [zephyrproject-rtos/zephyr#125901](https://github.com/zephyrproject-rtos/zephyr/pull/125901) exposed concrete gaps in both my implementation and my test assertions.

First, a reviewer supplied a two-phandle counterexample: `pinctrl-0 = <&uart_tx &uart_rx>`. My original macro only expanded the first phandle, silently dropping RX before the backend ever ran. Following STM32's property traversal pattern, I updated `Z_PINCTRL_STATE_PINS_INIT` to iterate over every phandle in the property and added a regression test covering two phandles and three pins.

![Upstream review catching missing RX pins in multi-phandle states](assets/rk3588-ioc-qemu-zephyr/slide-23.webp)

Two more review comments came from mutation-testing the driver directly on `native_sim`—deliberately breaking the implementation to see whether the unit tests noticed:

- **HIWORD write-enable checks**: deleting `mask << 16` still allowed all 13 original tests to pass. Tightening assertions to check the full 32-bit written value caused 8 tests to fail immediately when the mask was dropped.
- **Drive-width discrimination**: 33 Ω maps to code `1` in both the 2-bit and 3-bit tables, hiding width bugs. Switching the test case to 25 Ω (code `3` vs `5`) cleanly distinguishes the two lookup tables.

![Upstream review strengthening HIWORD and drive-width test assertions](assets/rk3588-ioc-qemu-zephyr/slide-24.webp)

Across both repositories, validation spans three complementary layers:

| Validation Layer | Runner | Coverage |
| --- | --- | --- |
| Zephyr unit tests | Twister + `native_sim` (two configs) | Macro expansion, pin validation, and full 32-bit register writes |
| QEMU model tests | `qtest` (`rk3588-pinmux-test`) | Direct IOC MMIO writes, named endpoint wiring, and dynamic rerouting |
| Guest integration | Zephyr guest on QEMU | Guest applies devicetree pinctrl state and reads back IOC registers |

On top of that, an external reviewer recently tested Zevorn's Rockchip GPIO PR ([zephyrproject-rtos/zephyr#127047](https://github.com/zephyrproject-rtos/zephyr/pull/127047)) on real hardware, confirming that this pinctrl and GPIO stack works cleanly on a physical board as well.

![Three-layer validation from native_sim to QEMU guest integration](assets/rk3588-ioc-qemu-zephyr/slide-25.webp)

Having both Zephyr and QEMU in mind makes end-to-end debugging straightforward. Forward, you trace from board DTS to macro expansion, 32-bit HIWORD writes, QEMU IOC callbacks, and ROCK 5B header pin 8. Backward, when a pin level disagrees with expectations, you walk back through board wiring, IOC routing, register writes, and devicetree settings to pinpoint the exact diverging layer. The corollary is equally important: if QEMU serves as your driver testbed, the hardware model itself must match the TRM faithfully—otherwise you end up validating a driver against a broken reference.

![Tracing a single write end to end from Zephyr DTS to ROCK 5B pin 8](assets/rk3588-ioc-qemu-zephyr/slide-26.webp)

## Working with AI Agents on Low-Level Systems Code

Throughout both PRs, I used Codex and DeepSeek to read hardware manuals, unpack upstream frameworks, inspect existing drivers, explain diffs, and iterate on review feedback (while reviewing and writing key replies to maintainers myself). My takeaway from these two projects is consistent: **AI agents are already fairly accurate at reading chip manuals, but across multiple iterations local edits can still drift away from a project's architecture and conventions.**

![How I used AI agents during development and review](assets/rk3588-ioc-qemu-zephyr/slide-27.webp)

One clear example showed up during QEMU development. Because SPI and I2C were added at different times using separate prompts, reading the combined code revealed that similar peripheral modeling responsibilities had drifted across both the SoC layer and the board layer. Stepping back and asking the agent why they lived in different layers quickly exposed the mismatch, letting us separate SoC/IOC behavior cleanly from ROCK 5B board wiring.

![Spotting SPI and I2C layering drift across iterations in QEMU](assets/rk3588-ioc-qemu-zephyr/slide-28.webp)

A second recurring issue raised in review was **hardcoded constants and duplicated logic**. Chip drivers touch many registers and bitfields, and generated code—especially from DeepSeek—tends to scatter raw magic numbers across functions. Even when every offset matches the manual, reviewers cannot be expected to cross-check a thousand-page TRM to decode `0x01`. Grouping hardware specifics into named constants and lookup tables and expressing uniform patterns through project macros keeps the code maintainable, while exercising judgment not to over-abstract one- or two-line snippets that will never be reused.

![Addressing hardcoded constants and duplicated logic raised in review](assets/rk3588-ioc-qemu-zephyr/slide-29.webp)

For newcomers entering large low-level open-source projects, three habits made the biggest difference for me:

1. **Study the manual and framework first**: have the agent break down the subsystem architecture and point you to mature references (such as Raspberry Pi or STM32 drivers) so you know key data types like `pinctrl_soc_pin_t` and where your code belongs; run local style and C safety checks before opening a PR so reviewers are not flooded with basic lint noise.
2. **Walk every diff carefully**: early on, ask the agent to suggest a reading order and explain the diff line by line. You do not need to memorize every nested macro on day one, but you must verify framework conformance and trace ownership along the call chain; over time, distill style rules into reusable agent instructions.
3. **Keep modeling and driver scope realistic**: tasks rarely specify every detail. When modeling ROCK 5B's 40-pin header in QEMU, UART byte streams are already handled by the `dw8250` chardev—the pinmux model only needs to capture mux selection, output enable, and logical levels, not bit-banged waveforms or analog circuitry. Likewise, keeping the Zephyr driver focused on core verifiable features keeps PRs reviewable.

![From studying frameworks and walking diffs to scoping implementation depth](assets/rk3588-ioc-qemu-zephyr/slide-30.webp)

In the end, good low-level upstream work is about fitting chip-specific quirks into each project's common framework: reusing Zephyr's `pinctrl` state API with full multi-phandle traversal, organizing QEMU cleanly across peripherals, SoC IOC, and board wiring, and giving reviewers one reproducible input paired with one observable output.

![Fitting chip-specific behavior into each project's common framework](assets/rk3588-ioc-qemu-zephyr/slide-31.webp)

## Appendix: RK3588 TRM Register Reference

For quick cross-referencing with the register offsets and two-stage routing walkthrough above, here are the three Rockchip RK3588 TRM V1.0 Part 1 excerpts and the reference index from the slides:

- **IOC Base Address Table** (TRM Part 1, pp. 685–686, Table 6-1): eight IOC register windows starting at `0xFD5F0000`.

![RK3588 TRM IOC base address table](assets/rk3588-ioc-qemu-zephyr/slide-32.webp)

- **Stage-1 Selection in `PMU2_IOC`** (TRM Part 1, p. 968, `GPIO0B_IOMUX_SEL_H`): `GPIO0_B5` occupies `[7:4]`; writing `0x8` delegates to `BUS_IOC`.

![Stage-1 IOMUX selection in PMU2_IOC](assets/rk3588-ioc-qemu-zephyr/slide-33.webp)

- **Stage-2 Selection in `BUS_IOC`** (TRM Part 1, p. 985, `GPIO0B_IOMUX_SEL_H`): writing `0xA` selects `UART2_TX_M0`.

![Stage-2 IOMUX selection in BUS_IOC](assets/rk3588-ioc-qemu-zephyr/slide-34.webp)

- **Reference Index**: TRM sections, ROCK 5B schematics, and upstream PR links.

![Talk references summary slide](assets/rk3588-ioc-qemu-zephyr/slide-35.webp)

## Live Q&A

**Zevorn: Have you worked with other RTOSes before Zephyr? Compared with your previous Linux work, how did the driver development experience feel?**

To be honest, I had not used other RTOSes seriously in embedded development before—my prior background was mostly embedded Linux. For me, the biggest difference was the layer I worked at. When writing Linux drivers previously, I mostly built on high-level abstractions such as application-facing or character-device drivers, rarely dealing directly with raw chip-level register bitfields and write semantics. Working on Zephyr was the first time I truly experienced chip-level driver development. Zephyr also supports higher-level peripheral drivers (such as I2C device drivers) that feel quite similar to Linux, so the biggest personal leap for me was moving down from upper-layer Linux drivers into bare-metal SoC register drivers.

## Resources

- Upstream Zephyr PR (merged): [zephyrproject-rtos/zephyr#125901](https://github.com/zephyrproject-rtos/zephyr/pull/125901) (`drivers: pinctrl: add Rockchip RK3588 IOC support`)
- MFCP QEMU PR (merged): [processmission/qemu#59](https://github.com/processmission/qemu/pull/59) (`hw/arm: add RK3588 IOC pin multiplexing for ROCK 5B`)
- Upstream review threads: [multi-phandle traversal](https://github.com/zephyrproject-rtos/zephyr/pull/125901#discussion_r4583204728), [HIWORD write-enable assertion](https://github.com/zephyrproject-rtos/zephyr/pull/125901#discussion_r4583232999), [25 Ω drive-width test](https://github.com/zephyrproject-rtos/zephyr/pull/125901#discussion_r4583400120)
- Rockchip GPIO upstream PR: [zephyrproject-rtos/zephyr#127047](https://github.com/zephyrproject-rtos/zephyr/pull/127047)
- RK3588 Technical Reference Manual: [Rockchip RK3588 TRM V1.0 Part 1](https://dl.khadas.com/products/edge2/datasheet/rockchip-rk3588-trm-v1.0-part1.pdf)
- Board schematics and docs: [Radxa ROCK 5B Documentation and Downloads](https://docs.radxa.com/en/rock5/rock5b/download)
- QEMU developer guides: [QEMU qdev API](https://www.qemu.org/docs/master/devel/qdev-api.html), [QEMU Memory API](https://www.qemu.org/docs/master/devel/memory.html)
- Speaker GitHub: [yydawx](https://github.com/yydawx)
