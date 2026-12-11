---
title: "Virtualization Technologies: From Software Translation to Nested Composition"
summary: "Tracing a single thread—who executes instructions, who translates addresses, who delivers events, and where the cost lands—from the Popek–Goldberg formal criteria through QEMU TCG binary translation, Armv8 + KVM hardware-assisted virtualization, and nested virtualization in Turtles and HyperTurtle."
date: "2026-12-10"
published_at: "2026-12-10"
author: "Jin Wang"
tags: ["Virtualization", "QEMU", "KVM", "ARM", "MFCP"]
cover: "assets/virtualization-from-tcg-to-nested/slide-01.webp"
cover_alt: "Virtualization Technologies: From Software Translation to Nested Composition cover slide"
video_url: "https://www.bilibili.com/video/BV1VvCWzUEFU/"
---

> This post is adapted from my December 10, 2026 talk at the MFCP Open-Source Practice Sharing session, *Virtualization Technologies: From Software Translation to Nested Composition*.

I'm Jin Wang from the Institute of Computing Technology, University of Chinese Academy of Sciences. This presentation began as a midterm report for my Advanced Operating Systems course, drawing as well on Zevorn's earlier open-source bootcamp tutorials on virtualization. Throughout the talk, I follow one recurring set of questions: **who executes guest instructions, who translates addresses, who delivers interrupts and events, and where does the virtualization cost land?** Along that thread, I examine three generations of implementations: pure software dynamic translation in QEMU TCG, hardware-assisted virtualization in Armv8 + KVM, and nested virtualization through two landmark papers—Turtles on getting multi-level semantics right, and HyperTurtle on cutting down cross-layer round-trips.

![Virtualization Technologies: From Software Translation to Nested Composition cover slide](assets/virtualization-from-tcg-to-nested/slide-01.webp)

## A Unified Framework and Fifty Years of Evolution

The talk is organized into five parts: Section 00 revisits Popek and Goldberg's 1974 formal criteria; Section 01 traces a concrete RISC-V instruction stream translated into x86-64 machine code by `qemu-riscv64`; Section 02 dissects Armv8.6-A + KVM across EL2, two-stage translation, GICv4, and SMMUv3; and Sections 03 and 04 unpack nested virtualization through Turtles and HyperTurtle.

To compare these distinct designs on equal footing, I break every system down along four engineering dimensions—**CPU, memory, interrupts, and devices**—asking the same questions in each: who controls resources and state, how does the fast path execute, when must the hypervisor intervene, and what does that intervention cost? Note that these four dimensions form an engineering framework rather than Popek and Goldberg's original taxonomy, whose formal machine model explicitly excluded I/O and interrupts.

Two structural choices are worth stating upfront. First, placing software translation alongside hardware assistance does not frame them as obsolete versus modern replacements. Both coexist in production systems: QEMU can emulate an entire foreign-ISA machine on its own, or hand CPU execution to KVM while retaining memory backing, device models, and machine orchestration. Second, splitting nested virtualization into two chapters reflects two distinct criteria: Turtles asks how to preserve multi-level semantics without dedicated hardware nesting support, whereas HyperTurtle asks how to cut cross-layer round-trips once nesting already works. Their reported performance figures sit on different baselines and cannot be compared side by side.

![Talk roadmap and unified analysis framework](assets/virtualization-from-tcg-to-nested/slide-02.webp)

Viewed along a fifty-year timeline, the evolution pivots around a handful of milestones:

- **1974 (Popek & Goldberg, CACM)**: Defined a VMM through three properties and proved the sufficient condition *sensitive instructions ⊆ privileged instructions*, turning virtualizability into a formal question.
- **2005 (Bellard, QEMU, USENIX ATC)**: Made portable cross-ISA full-system emulation practical through dynamic translation (originally built on `dyngen`, later succeeded by modern TCG).
- **2010 (Ben-Yehuda et al., Turtles, OSDI '10)**: Collapsed multi-level semantics onto single-level x86 hardware by synthesizing VMCSs, folding page tables, and supporting multi-level device assignment in software.
- **2013 (Intel Haswell VMCS shadowing)**: Added hardware VMCS shadow copies so most L1 `vmread`/`vmwrite` operations no longer trap to L0, separating "sensitive" from "must trap."
- **2014 (Dall & Nieh, KVM/ARM, ASPLOS '14)**: Organized Arm virtualization around EL2, two-stage address translation, and split-mode execution, a foundation extended later by VHE.
- **2025 (Ben Zur et al., HyperTurtle, USENIX ATC '25)**: Offloaded L1 fault-handling logic into verified eBPF hyperupcalls executed directly inside L0 to shorten the nested critical path.

Two watersheds run through these fifty years: **who executes guest instructions** (from software translation to native execution) and **who absorbs cross-layer overhead** (from trap-and-forward to hardware copies and in-place execution).

![Fifty years and four turning points from formal criteria to cross-layer optimization](assets/virtualization-from-tcg-to-nested/slide-03.webp)

## Formal Criteria: Popek and Goldberg's Definition and Boundaries

### Three Properties and the Sufficient Condition

Popek and Goldberg defined a Virtual Machine Monitor (VMM) through three properties:

1. **Equivalence**: A program running under the VMM exhibits behavior indistinguishable from running on bare hardware, with only two permitted exceptions: differences in available resource quantities and differences in timing.
2. **Resource Control**: The VMM maintains complete control over memory and peripherals; guest software cannot touch unallocated resources, and allocated resources can be reclaimed at any time.
3. **Efficiency**: A statistically dominant fraction of guest instructions must execute directly on the physical processor without VMM intervention.

That third efficiency property formally excludes pure interpreters and software emulators from the classical VMM definition. When QEMU runs cross-ISA workloads, it accelerates dynamic emulation rather than achieving direct native execution.

On top of those properties sits the well-known **sufficient condition**: if the set of **sensitive instructions** (those capable of observing or modifying machine control state) is a subset of **privileged instructions** (those that trap when executed in user mode), a VMM satisfying all three properties can be constructed—most directly via trap-and-emulate. Because the condition is sufficient rather than necessary, failing it does not make virtualization impossible. It also helps to remember two boundaries of the 1974 model: its abstract machine only modeled processor modes and relocation-bounds memory while excluding I/O and interrupts, and its recursive virtualization theorem additionally requires timing independence without guaranteeing low overhead.

![Popek and Goldberg formal criteria: three properties and sufficient condition](assets/virtualization-from-tcg-to-nested/slide-04.webp)

### Classic Counterexample: `pushf` and `popf` on Early x86

This theorem explains why 1990s x86 was famously described as "not virtualizable." Classic x86 contained sensitive instructions that failed to trap in user mode, with `pushf` and `popf` as the textbook example:

```asm
pushf                   ; push EFLAGS onto stack; IF = bit 9
popf                    ; pop stack into EFLAGS to toggle interrupts
                        ; when CPL > IOPL, IF update is silently dropped
cli                     ; contrast: protected by IOPL
                        ; when CPL > IOPL, raises #GP and traps to VMM
```

In ring 3, `cli` and `sti` are governed by IOPL and raise a general protection fault (`#GP`) when `CPL > IOPL`, handing control cleanly to the VMM. By contrast, `pushf` and `popf` execute silently in ring 3 without trapping, ignoring writes to the interrupt-enable flag (`IF`, bit 9) when `CPL > IOPL`. The VMM catches `cli`, yet misses `popf`.

Equivalence breaks from either direction: letting `IF` take effect lets the guest toggle the host's interrupt flag, violating resource control; blocking it means guest writes to `IF` vanish silently while `pushf` exposes the host's `IF`, making VMM execution distinguishable from bare hardware. Because classic trap-and-emulate could not intercept such instructions, VMware turned to dynamic binary translation to rewrite them into VMM calls. Intel only closed the architectural gap in 2005 when VT-x moved `IF` into VMCS guest state. What failed on early x86 was merely the *sensitive ⊆ privileged* sufficient condition; changing the mechanism—binary translation or hardware extensions—restored full virtualizability.

![Classic x86 counterexample: pushf and popf are sensitive yet unprivileged](assets/virtualization-from-tcg-to-nested/slide-05.webp)

## Software Virtualization: Tracing QEMU TCG Dynamic Binary Translation

### Why a Straight-Line Instruction Stream Splits into Two TBs

The clearest way to inspect software virtualization is to trace a tiny binary through QEMU. In compiler control-flow graphs, a basic block contains no branch instructions. QEMU's main CPU loop indexes a Translation Block (TB) cache by guest PC: on a cache miss, it translates guest instructions into architecture-neutral TCG IR (Tiny Code Generation Intermediate Representation), performs instruction selection and local register allocation, emits host machine code into the cache, and jumps into it.

I wrote a 10-instruction straight-line RISC-V program—three arithmetic instructions, one `rdcycle` to read the cycle counter, address computation, a memory load, an addition, and an `ecall` exit—with zero branches, and ran it under `qemu-riscv64 10.2.1` with `-d in_asm,op,out_asm`. Intuitively, a branch-free sequence should form a single TB. Instead, QEMU split it into two separate `IN:` blocks: TB1 with 4 instructions (`0x100e8–0x100f0`) and TB2 with 6 instructions (`0x100f4–0x10108`).

The split occurs right after `rdcycle t5` for three reasons:

1. **`rdcycle` cannot be expressed in generic TCG IR**: TCG IR has only around a hundred architecture-neutral ops. Reading a RISC-V CSR has no direct IR primitive, so the frontend emits `call csrr` to delegate semantics back to C helper `helper_csrr`.
2. **Translation-time assumptions become unsafe after a CSR helper**: CSR operations can raise illegal-instruction exceptions, and CSR writes can alter `mstatus.MIE`, privilege level, or page-table base `satp`. The CSR translator therefore calls `translator_io_start`, sets `is_jmp = DISAS_TOO_MANY` to make this instruction the final one in the block, and closes the block with `exit_tb`.
3. **Semantics—not control flow—determine TB boundaries**: There is not a single branch in the program, yet it becomes two TBs. Calling a helper does not inherently end a block either (`call csrr` returns normally); terminating the TB is an explicit safety choice by the CSR translation path.

![QEMU TCG measurement: a straight-line instruction stream split into two TBs](assets/virtualization-from-tcg-to-nested/slide-06.webp)

### Dissecting TB1: Constant Folding, `env` Slots, and Helper ABI

Comparing TB1's guest disassembly (`IN`), TCG IR (`OP`), and host x86-64 code (`OUT`) side by side highlights four engineering details:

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

- **Guest registers live in `env`**: Host `%rbp` points to `CPUArchState` (`env`). Offset `0x28(%rbp)` is `gpr[5]` (`t0`), `0x30(%rbp)` is `t1`, and `0x38(%rbp)` is `t2`. Immediate loads write straight into these memory slots without touching host registers.
- **TCG folds constants instead of stamping out per-instruction templates**: Rather than executing an addition at runtime, the optimizer folds `3 + 4` into `0x7` during translation and writes `$0x7` directly into `0x38(%rbp)`.
- **Helper calls enforce the System V AMD64 ABI**: Any host caller-saved registers holding live TCG temporaries (which represent guest registers) would be clobbered across `call helper_csrr`, so TCG spills them back to `env` beforehand. Combined with TB-local register allocation flushing live state back to host memory at every block exit, this accounts for a large part of why pure software TCG runs far slower than native execution.
- **The block prologue checks for asynchronous exits**: `mov -0x10(%rbp), %ebx` followed by `jl tb_exit` has nothing to do with guest semantics; it polls exit requests so external interrupts or `cpu_exit` can break out of running TBs.

![TB1 three-layer comparison: three arithmetic ops and a CSR read](assets/virtualization-from-tcg-to-nested/slide-07.webp)

### Dissecting TB2: Address Folding, Memory Access, and Exception Exit

TB2 covers the remaining 6 instructions starting at `0x100f4`:

- **PC-relative addresses fold at translation time**: Because the translator already knows the current PC, `auipc t3, 1` and `addi t3, t3, 24` collapse into the constant `0x1110c`, stored directly into `0xe0(%rbp)`.
- **Memory loads diverge sharply between user mode and full-system mode**: `lw t4, 0(t3)` becomes `qemu_ld_i64`. In `qemu-user`, guest addresses live directly inside the QEMU process address space, so a single sign-extending `movslq (%rbx), %rbx` completes the load. In full-system emulation, TCG must first probe the software TLB tag and fall back to the software MMU helper to walk guest page tables on a miss.
- **`ecall` compiles to a noreturn helper**: The system call becomes `call raise_exception` with exception code `8` (U-mode `ecall`). Because the helper never returns, no further code is emitted after the call; control returns to the QEMU main loop, which issues the host `exit` syscall. With `42` stored in memory plus `7` from TB1, the process exits with code `49`.

![TB2 three-layer comparison: address computation, memory load, and syscall exit](assets/virtualization-from-tcg-to-nested/slide-08.webp)

## Hardware-Assisted Virtualization: Four Dimensions in Armv8 and KVM

Pure software translation processes every instruction through translation and emulation, falling outside Popek and Goldberg's efficiency criterion. Turning to hardware-assisted virtualization, let's examine **Armv8.6-A + Linux KVM** across CPU, memory, interrupts, and devices to see what hardware accelerates and what remains in software.

### CPU Dimension: The `vCPU` Object and Two Switching Primitives

A `vCPU` relates to a physical CPU the same way an OS thread relates to a physical CPU: both time-share hardware by saving and restoring execution state. KVM decides which `vCPU` runs on which core, and the mechanics reduce to two primitives: `vmentry` and `vmexit`.

In KVM, a `vCPU` is an in-memory object whose architectural state lives in `kvm_vcpu_arch.ctxt` (general-purpose registers, system registers, PC, and PSTATE). On `vmentry`, the tail of `__guest_enter` restores registers in batches via `ldp` and finally executes `eret`, using `SPSR_EL2` and `ELR_EL2` to drop into EL1/EL0. From that instruction onward, guest code runs natively on silicon with zero translation.

When a trapped operation, exception, or interrupt occurs, `vmexit` vectors via `VBAR_EL2` into `__kvm_hyp_vector`. Synchronous exceptions read `ESR_EL2` to inspect the exception class (EC), encode an exit reason in `x0`, and branch to `__guest_exit` (joined by the IRQ, FIQ, and SError handlers) to save registers back into `vcpu->arch.ctxt`. On entry to EL2, hardware only writes `ELR_EL2`, `SPSR_EL2`, and `ESR_EL2` automatically; every general-purpose, floating-point, and system register is saved and restored by software. The `vCPU` is fundamentally an in-memory object, and the physical CPU is just its temporary parking spot.

![Hardware-assisted CPU virtualization: vCPU object, vmentry, and vmexit](assets/virtualization-from-tcg-to-nested/slide-09.webp)

### Memory Dimension: Two-Stage Translation and Shadow Page Tables

Memory accesses from an Armv8 guest traverse two hardware translation stages:

- **Stage-1 (guest-managed)**: Controlled by `TTBR0_EL1`/`TTBR1_EL1` and `TCR_EL1`, translating guest virtual addresses (VA) to intermediate physical addresses (IPA—what the guest believes are physical addresses).
- **Stage-2 (hypervisor-managed)**: Controlled by `VTTBR_EL2` and `VTCR_EL2`, translating IPA to real host physical addresses (PA).

Each stage maintains its own page tables, with effective permissions given by their intersection. One subtle overhead is that the guest's Stage-1 page tables themselves reside in IPA space, meaning every table lookup during a Stage-1 walk must pass through Stage-2 first.

Shadow page tables actually make three appearances across virtualization history. Before hardware added Stage-2 (EPT/NPT on x86), hypervisors had to compose guest page tables and `IPA -> PA` mappings in software into a single shadow table; runtime walks were fast, but every guest page-table write had to trap for synchronization. Once Stage-2 entered silicon, hypervisors only managed `IPA -> PA`, guest page-table updates became ordinary stores again, and shadow paging left the critical path. Yet in nested virtualization, shadowing returns: L0 must build `EPT02` as a lagging shadow copy of L1's `EPT12`. Shadow paging never disappeared—its target simply shifted from guest page tables to L1's EPT.

![Hardware-assisted memory virtualization: two-stage translation and shadow page table evolution](assets/virtualization-from-tcg-to-nested/slide-10.webp)

### Interrupt Dimension: Trap-and-Inject vs GICv4 Direct vLPI Delivery

Armv8 supports two interrupt delivery paths for guests:

- **Conventional path (via EL2)**: Device or timer interrupts route to EL2, where KVM looks up the virtual interrupt, marks it pending, and writes a GIC List register; after returning to the guest, the GIC virtual CPU interface delivers it to EL1. Every interrupt pays an EL2 round-trip.
- **GICv4 direct injection (straight to EL1)**: Virtual LPIs (vLPIs) are routed by the ITS through the `vPE table` directly into the target vPE's `Virtual pending table` and delivered to EL1 without ever entering EL2.

Direct delivery relies on one prerequisite: **the target vPE (Virtual Processing Element) must currently be resident on that physical CPU's Redistributor**. Linux KVM manages this through three coordinated steps:

1. **Tied to the `vCPU` lifecycle**: `struct its_vpe` is embedded directly inside `kvm_vcpu.arch.vgic_cpu.vgic_v3`, one-to-one with the `vCPU`.
2. **Binding on schedule-in**: When a `vCPU` is scheduled onto a physical core, KVM writes its vPE pending and property table base addresses into `GICR_VPENDBASER` and `GICR_VPROPBASER` and sets `Valid`; hardware then updates pending bits and injects vLPIs autonomously.
3. **Unbinding and doorbell wakeup on schedule-out**: When the `vCPU` leaves the core, KVM clears `Valid` and reclaims state. Subsequent vLPIs are recorded in the in-memory pending table. If the `vCPU` is halted in `WFI`, hardware fires a per-vCPU host physical interrupt—the **doorbell**—solely to wake the host `vCPU` thread (never delivered to the guest). Once the `vCPU` becomes resident again, hardware delivers the queued vLPIs.

GICv4 removes software overhead while a vPE is resident, while mapping configuration, residency transitions, and wakeup scheduling remain KVM's responsibility.

![Hardware-assisted interrupt virtualization: EL2 injection vs GICv4 direct vLPI delivery](assets/virtualization-from-tcg-to-nested/slide-11.webp)

### Device Dimension: Securing DMA Boundaries with SMMUv3

With device passthrough, DMA bypasses the CPU entirely. That creates a hazard: physical devices issue DMA using host physical addresses, whereas a guest driver only knows IPAs and writes IPAs into device DMA descriptors. Left unchecked, DMA would read or corrupt arbitrary host memory, breaking Popek and Goldberg's resource-control guarantee.

Emulating and translating every descriptor in software via trap-and-emulate is too slow for high-throughput I/O. The hardware answer is to place an IOMMU on the I/O path—**SMMUv3** on Armv8:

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

Each device's DMA transactions carry a `StreamID` that indexes into the Stream Table to locate a `Stream Table Entry (STE)`. The STE's `Config` field controls which translation stages are active, `S2TTB` supplies the Stage-2 page-table base for `IPA -> PA` translation, and `S1ContextPtr` optionally points to Context Descriptors (CD) holding Stage-1 `TTB0/1`, `ASID`, and `MAIR` (with `SubstreamID/PASID` selecting only Stage-1 contexts).

For example, consider a passthrough NIC with `StreamID = 0x10` and `s2vmid = 7`, mapped so `IPA 0x4000_0000 -> PA 0x1_2000_0000`. When the guest writes `0x4000_1000` into a descriptor, the DMA lands cleanly at `0x1_2000_1000`; writing an address outside its mapped domain triggers a hardware translation fault, enforcing strict memory isolation on the I/O path.

![Hardware-assisted device virtualization: SMMUv3 securing DMA boundaries](assets/virtualization-from-tcg-to-nested/slide-12.webp)

### Four-Dimension Summary: Hardware Provides Mechanisms, Software Manages Policy

Placing software translation and hardware assistance side by side across all four dimensions clarifies the division of labor:

| Dimension | QEMU Pure Software (CPU expanded) | Arm + KVM Hardware Assistance | Remaining Software Responsibilities |
| --- | --- | --- | --- |
| **CPU** | TCG translation to host code, TB cache reuse, helpers for sensitive ops | Native EL1/EL0 execution; selective EL2 traps via `HCR_EL2` | Trap configuration, `vCPU` context switching, and scheduling |
| **Memory** | Software MMU and software TLB walking guest page tables | Stage-1 + Stage-2 translation walked and cached by hardware MMU | memslot lookup, Stage-2 fault handling, and TLB invalidation |
| **Interrupts** | Emulated controller tracking pending state via architectural exceptions | GICv3 virtual CPU interface; GICv4 direct vLPI injection | Mapping setup, vPE residency switching, and doorbell wakeups |
| **Devices** | `MemoryRegion` callbacks for MMIO handled by software backends | SMMUv3 enforcing real DMA isolation; emulated, virtio, and passthrough coexist | Device models, reset, live migration, and interrupt routing |

Hardware strips software out of high-frequency fast paths, while policy—deciding when and how to combine these mechanisms—remains firmly in software. Nested virtualization pushes that exact division one level higher.

![Hardware-software collaboration summary across four dimensions](assets/virtualization-from-tcg-to-nested/slide-13.webp)

## Nested Virtualization (Part 1): Making Multi-Level Semantics Work in Turtles

### Three-Layer Architecture and Asymmetric Resource Ownership

Nested virtualization arises naturally in cloud computing: a cloud provider runs a bare-metal hypervisor (**L0**) to hand out tenant virtual machines, and a tenant wants to run its own hypervisor (**L1**, such as Linux with KVM enabled) inside that cloud instance to launch inner VMs (**L2**, such as Kata Containers microVMs or kernel-development testbeds).

The **Turtles** paper (OSDI '10) tackled how to run unmodified L1 hypervisors on x86 hardware that only supported a single virtualization layer. The core difficulty is not "adding one more privilege ring," but **asymmetric resource ownership**: L1 and its L2 guests reside inside the same L0 VM. L1 believes it manages L2, yet real hardware only obeys L0—L1's `1-2` control state sits purely in memory and is never loaded by the processor. Consequently, whenever L2 exits, control jumps straight to L0 rather than L1.

L0 therefore acts as an **ownership arbiter** rather than a blind forwarder:
- External interrupts, NMIs, and intercepts requested solely by L0 are handled directly in L0 before resuming L2; from L1's perspective, they never happened.
- Events belonging to L1 traverse the full `L2 exit -> L0 arbiter -> L1 handler -> L0 re-entry -> L2 resume` chain.

Across both CPU and memory, Turtles applies one uniform synthesis pattern: **combine L1's intent (`VMCS12` / `EPT12`) with L0's constraints (`VMCS01` / `EPT01`) into a single hardware-executable artifact (`VMCS02` / `EPT02`)**.

![Turtles problem setup: three-layer nesting and asymmetric resource ownership](assets/virtualization-from-tcg-to-nested/slide-14.webp)

### CPU Dimension: Three VMCSs and Four Synthesis Rules

Under x86 VT-x, nested virtualization involves three Virtual Machine Control Structures:
- **`VMCS01`**: L0's real VMCS for running L1;
- **`VMCS12`**: L1's logical VMCS for L2, stored purely in memory and never loaded onto hardware;
- **`VMCS02`**: L0's synthesized VMCS actually loaded onto the processor to run L2.

Synthesizing `VMCS02` follows four rules:

1. **Replace `host state` wholesale**: `VMCS02.host` must hold L0's own state (with `HOST_RIP` pointing to L0's `vmx_vmexit`), because L2 exits always land in L0.
2. **Copy `VMCS12.host` into `VMCS01.guest`**: Hardware provides only two register banks (guest and host), with no third bank for "L1's host state as a hypervisor." When forwarding an L2 exit to L1, L0 borrows `VMCS01.guest` so L1 resumes at its own registered exit handler.
3. **Copy `guest state` directly except `CR0`/`CR4`**: `CR0` and `CR4` are governed by guest/host masks; `VMCS02` holds the merged effective values, while read shadows control what L2 observes.
4. **Bitwise-OR `control data`**: `VMCS02`'s intercept set satisfies `VMCS02 ⊇ VMCS01 ∪ VMCS12`. Taking the union adds every event that L1 wants to intercept even when L0 would not—a structural source of elevated exit rates under nesting.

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

Because L1 executes in non-root mode, every VMX instruction it runs (`vmread`, `vmwrite`, `vmlaunch`, `vmresume`, each with its own exit reason such as `VMLAUNCH = 20` and `VMRESUME = 24`) traps to L0 and dispatches to a dedicated `handle_*` routine. One terminology boundary is worth noting: "VMCS shadowing" in the Turtles paper refers to L0 maintaining `VMCS12` in software, distinct from the later Intel Haswell hardware feature of the same name.

![Turtles CPU dimension: three VMCSs and four synthesis rules](assets/virtualization-from-tcg-to-nested/slide-15.webp)

### Memory Dimension: Collapsing Three Address Layers with Multi-Dimensional Paging

Nested guests introduce three address translation steps: L2 VA → L2 GPA (via L2's page table) → L1 GPA (via `EPT12`) → host machine PA (via `EPT01`). Since hardware MMUs only walk two layers at once (one guest table plus one EPT), the extra layer must be collapsed.

Turtles analyzes three nested MMU designs: shadow-on-shadow, shadow-on-EPT, and the highest-performing approach, **Multi-Dimensional Paging (EPT on EPT)**. In the first two models, L1 runs L2 with shadow page tables, causing every L2 page fault and page-table write to trap through L0 into L1. Under EPT on EPT, L0 applies three mechanisms:

1. **Capability virtualization**: L0 exposes virtual EPT support to L1, prompting L1 to construct `EPT12`.
2. **Folding**: L0 composes `EPT12` with `EPT01` on demand into a single hardware-loaded `EPT02` (`L2 GPA -> host PA`), letting silicon walk just two levels (L2 page table + `EPT02`).
3. **Fault triage**: When L2 misses in `EPT02` and exits to L0, L0 inspects `EPT12`. If `EPT12` already maps the page, L0 joins it with `EPT01`, populates `EPT02`, and resumes L2; if `EPT12` is also missing the entry, L1 has not allocated that page yet, so L0 injects the EPT fault into L1.

Thus `EPT02` revives shadow paging: hardware EPT eliminated shadowing for single-level guests, only for nested virtualization to bring it back one layer up.

![Turtles memory dimension: collapsing three address layers into two hardware levels](assets/virtualization-from-tcg-to-nested/slide-16.webp)

### The Cost of a Lagging Copy: Why One Fault Exits Twice

When both `EPT12` and `EPT02` miss on the same address, on-demand folding amplifies switching overhead sharply. As illustrated in HyperTurtle's breakdown of standard nested paging, resolving one demand-paged fault takes **9 steps and 6 world-switches** (compared to 2 world-switches without nesting):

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

The wasted trip happens between steps 4 and 7: in step 4, L1 allocates a frame, updates its `EPT12` blueprint, and executes `vmresume` through L0 back to L2. Because `EPT02` is a **lagging copy** of `EPT12`, step 8 has not copied the new mapping yet. At step 7, L2 re-executes the faulting instruction, immediately misses in `EPT02` a second time, and traps back to L0—only then does step 8 populate `EPT02` so step 9 can succeed.

![Cost of lagging shadow EPT02: nine steps and six world-switches for one fault](assets/virtualization-from-tcg-to-nested/slide-17.webp)

### Architectural Boundary: How Hardware Copies Remove Hot-Path Trapping

Beyond page faults, every `vmread` or `vmwrite` from L1 suffers severe amplification under trap-and-emulate—updating a single 8-byte VMCS field triggers full context save and restore. This reveals an important boundary principle: **what determines whether an instruction traps is where its effect lands, not whether it wears a "sensitive" label**.

L1's `vmread`/`vmwrite` traps under trap-and-emulate because silicon lacks an isolated control structure that can absorb L1's access safely. Once hardware supplies an L0-bounded copy, the very same instruction executes in place:

- **x86 (Intel Haswell VMCS shadowing)**: L0 links a `shadow VMCS` into `VMCS01`'s link pointer alongside two 4 KB `VMREAD`/`VMWRITE` bitmaps (one bit per field). Fields with bit 0 execute directly against the shadow copy without exiting. Linux KVM marks 24 writable and 12 read-only fields in `vmcs_shadow_fields.h`, synchronizing changes via `copy_shadow_to_vmcs12()` at three points: L1-to-L2 entry, `vmclear`/`vmxoff`, and nested state export.
- **Arm (`FEAT_NV` / `FEAT_NV2`)**: Armv8.3 `FEAT_NV` turns EL1 accesses to EL2 system registers from `UNDEFINED` exceptions into EL2 traps. Armv8.4 `FEAT_NV2` goes further: with `HCR_EL2.NV=1` and `NV2=1`, hardware rewrites those register accesses into ordinary memory `load`/`store` operations targeting a memory page pointed to by `VNCR_EL2`, which L0 owns and synchronizes.

The two designs differ structurally—shadow control structures versus memory-backed register redirection, with distinct instructions and invalidation semantics—yet they share one core rule: whenever hardware exposes an L0-constrained copy, traps move off the hot path and turn into copy-consistency maintenance, while `VMEntry`/`VMExit`, TLB invalidation, and interrupt delivery still return to L0.

![Architectural boundary: x86 VMCS shadowing vs Arm FEAT_NV and NV2](assets/virtualization-from-tcg-to-nested/slide-18.webp)

## Nested Virtualization (Part 2): Cross-Layer Optimization in HyperTurtle

### Moving Execution with Verified eBPF Hyperupcalls

Hardware copies remove VMCS field-access traps, yet leave the 9-step nested EPT fault intact. In systems engineering, adding a layer of abstraction simplifies complex composition, but every crossing carries mode switches, translation, and event forwarding. **HyperTurtle** (USENIX ATC '25) exemplifies cross-layer optimization: keep the L0/L1/L2 abstraction intact, yet avoid crossing the L0/L1 boundary on hot paths.

Instead of bouncing `L2 -> L0 -> L1 -> L0 -> L2` (plus the lagging second miss) for every `EPT12` fault, HyperTurtle **relocates where the handler runs**. L1 compiles its page-fault logic into a verifier-checked eBPF program—called a **hyperupcall**—and attaches it to L0's EPT fault path. When L2 misses, L0 executes that eBPF program directly in place to update `EPT12`, immediately composes `EPT02`, and resumes L2. Policy remains L1's (L1 writes the program), isolation remains L0's (enforced by the eBPF verifier and restricted helpers), and the cost shifts from cross-layer round-trips to maintaining shared-state consistency.

![HyperTurtle overview: forwarding an EPT fault to L1 vs handling it in place in L0](assets/virtualization-from-tcg-to-nested/slide-19.webp)

### Fast-Path Mechanics: In-Place `EPT12` Population and Four Fallbacks

Before launching L2, L1 registers one eBPF hook with L0. Crucially, the hook only populates `EPT12` on L1's behalf and never writes `EPT02` directly; L0 still composes `EPT02` via its standard rules. What disappears is the costly round-trip into L1 (and the redundant second exit at step 7), while both `EPT12` creation and `EPT02` synchronization remain intact.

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

The fast path obtains an L1 physical frame `M` from two sources:
1. **QEMU's ordinary process page table**: Inside L1, QEMU is a regular user-space process backing L2 memory via `mmap`, so memslots define a fixed mapping from L2 GPA `P` to QEMU VA `V`. Walking QEMU's process page table (not EPT) lets the hook reuse any frame already mapped there.
2. **A pre-allocated frame pool**: Because complex kernel allocations are ill-suited to eBPF, L1 asynchronously refills a pool of blank physical frames (`frame_pool`). On a QEMU page-table miss, the hook pops a frame from the pool and installs it in `EPT12`.

Both paths append `P` to `fault_log01` and return `SUCCESS`, letting L0 finish `EPT02` and resume L2. Equally important are the **four explicit `FALLBACK` gates**: lock contention on the shared lock, a full ring log, an empty frame pool, or concurrent L1 handling of the same page. Whenever any edge case appears, the hook aborts immediately and falls back to the unmodified L1 slow path—the safety net that makes in-place execution viable.

![HyperTurtle fast path: replacing L1 entry with in-place eBPF execution in L0](assets/virtualization-from-tcg-to-nested/slide-20.webp)

### Deferred Reconciliation: Dual Logs, Shared Lock, and Evaluation Scope

Allowing L2 to resume immediately creates a temporary divergence: mappings newly installed in `EPT12`—especially frames drawn from `frame_pool`—are not yet reflected in L1's QEMU process page table. HyperTurtle separates "let L2 keep running" from "reconcile L1's page tables" using **two directional ring logs and one shared lock**:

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

- **`fault_log01` (L0 → L1)**: Records every page populated by the hyperupcall. On the next vm-exit into L1 triggered for any other reason, L1 drains the ring buffer and proactively faults each corresponding QEMU virtual address into QEMU's page table.
- **`fault_log10` (L1 → L0)**: Guards the reverse race. When QEMU or `virtiofsd` inside L1 faults on a shared guest-memory page first, `wrapped_shmem_fault` acquires the shared lock, reuses any `EPT12` mapping already installed by L0, and records `P` in `fault_log10` so the L0 hyperupcall backs off if it sees the same page concurrently.

In the authors' evaluation of demand-paged 1 GiB memory inside Kata Containers, HyperTurtle reduces average EPT fault latency by roughly **5.25×** and P99 latency by **4.76×** over standard nested virtualization, cutting Kata boot time by **27%** with 4 KiB pages and **8%** with 2 MiB hugepages. Keep the scope clear: these gains measure fault-heavy paths and cold boot rather than a blanket 5× whole-system speedup, and the prototype currently relies on shmem-backed guest memory, does not allocate hugepages on the fast path, and attaches a global EPT hook supporting a single L2 per L1. Further production evaluation would also need to track fallback rates, lock contention, and log pressure to verify that reconciliation never eats back the saved switches.

![HyperTurtle L1 deferred reconciliation: dual logs and shared lock](assets/virtualization-from-tcg-to-nested/slide-21.webp)

## Key Takeaways and Abstraction Tradeoffs

Stepping back across software translation, hardware assistance, and two generations of nested virtualization leaves three takeaways:

1. **All four dimensions must work in concert**: CPU, memory, interrupts, and devices represent execution, addressing, asynchronous events, and data paths of one machine. Address translation governs both CPU loads and DMA safety, interrupt delivery depends on `vCPU` residency and device backends, and I/O completion loops back into interrupts—no single dimension explains how a VM works in isolation.
2. **Hardware removes software from hot paths, while policy and semantics stay in software**: Stage-2 offloads address walks while KVM manages backing memory and faults; GICv4 injects vLPIs directly only for resident vPEs; SMMUv3 constrains DMA without implementing NICs, disks, or migration.
3. **Nested virtualization is a two-step progression—correctness first, cost reduction second**: Turtles establishes correct composition across resource boundaries at the cost of amplified world-switches; HyperTurtle trims that overhead selectively on hot paths that can be safely offloaded with bounded consistency cost.

What makes all three eras genuinely comparable is where **execution, state, and policy** live: software translation keeps all three inside a host process; hardware assistance offloads execution mechanisms while keeping management in software; nested virtualization redistributes handling logic across resource boundaries and upper-layer policy. Notably, cross-layer optimizations like HyperTurtle require L1 to cooperate explicitly with L0—meaning L1 knows it runs inside a VM, deliberately trading away part of Popek and Goldberg's strict equivalence property in exchange for critical-path speed. The history of virtualization is a continuous search for balance between cutting cross-layer overhead and preserving control boundaries.

![Conclusion: three key takeaways and abstraction tradeoffs](assets/virtualization-from-tcg-to-nested/slide-22.webp)

## Live Q&A

**Q1: If a cloud provider already gives tenants a virtual machine via L0, why run another virtual machine inside it?**

**A**: Cloud providers slice bare-metal servers into tenant VMs (L1) rather than handing out raw physical machines. Once a tenant receives that cloud instance, their own workloads may still require virtualization—for instance, running microVM-based secure containers like Kata Containers inside the cloud VM, or launching isolated guest kernels for testing. That naturally creates the three-layer stack of cloud provider L0, tenant hypervisor L1, and inner workload VM L2.

**Q2: Where do the main commercial value and practical use cases of nested virtualization show up?**

**A**: Two scenarios stand out. The first is **stronger container isolation in production**: when Linux namespaces and cgroups (as in standard Docker) are not strong enough, teams deploy VM-backed container runtimes such as Kata Containers or runV under Kubernetes so each workload gets its own kernel and hardware boundary—which requires nested virtualization whenever the Kubernetes nodes themselves are cloud VMs. The second is **development and experimentation isolation**: on my own workstation, L0 runs Arch Linux, L1 runs an Ubuntu workspace VM, and inside L1 I let coding agents or OS experiments spin up QEMU guests as L2, keeping kernel experiments cleanly isolated from the development environment.

## Resources

![Primary references and source pointers](assets/virtualization-from-tcg-to-nested/slide-23.webp)

- **Online Slide Deck**: [Virtualization Technologies: From Software Translation to Nested Composition (Interactive Slides)](https://virtualization.kingfiox.work/)
- **Key Papers**:
  - Gerald J. Popek & Robert P. Goldberg (1974), [Formal Requirements for Virtualizable Third Generation Architectures](https://doi.org/10.1145/361011.361073), *Communications of the ACM*, 17(7): 412–421
  - Fabrice Bellard (2005), [QEMU, a Fast and Portable Dynamic Translator](https://www.usenix.org/legacy/events/usenix05/tech/freenix/bellard.html), *USENIX ATC (FREENIX)*: 41–46
  - Muli Ben-Yehuda et al. (2010), [The Turtles Project: Design and Implementation of Nested Virtualization](https://www.usenix.org/conference/osdi10/turtles-project-design-and-implementation-nested-virtualization), *USENIX OSDI '10*
  - Christoffer Dall & Jason Nieh (2014), [KVM/ARM: The Design and Implementation of the Linux ARM Hypervisor](https://doi.org/10.1145/2541940.2541946), *ASPLOS '14*: 333–348
  - Ori Ben Zur et al. (2025), [Accelerating Nested Virtualization with HyperTurtle](https://www.usenix.org/conference/atc25/presentation/zur), *USENIX ATC '25*: 987–1002
- **Architecture Specifications and Reference Source**:
  - [Arm Architecture Reference Manual for A-profile architecture (DDI 0487)](https://developer.arm.com/documentation/ddi0487/latest)
  - [Arm Generic Interrupt Controller Architecture Specification (IHI 0069)](https://developer.arm.com/documentation/ihi0069/latest)
  - [Arm System Memory Management Unit Architecture Specification (IHI 0070)](https://developer.arm.com/documentation/ihi0070/latest)
  - QEMU `accel/tcg` and Linux `arch/arm64/kvm`, `arch/x86/kvm/vmx`, `drivers/iommu`
