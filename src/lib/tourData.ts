export type TourLesson = {
  num: number;
  title: string;
  tag: string;
  tagClass: string;
  text: string;
  insight: string;
};

export const TOUR_LESSONS: TourLesson[] = [
  {
    num: 1,
    title: "Why GPU Programming?",
    tag: "Motivation",
    tagClass: "badge-cyan",
    text: `
      <h4>The Memory Wall &amp; Moore&rsquo;s Law</h4>
      <p>For decades, CPU clock speeds scaled with Moore&rsquo;s Law &mdash; but around 2005, power density hit a wall.
      Single-thread performance gains slowed to ~3&ndash;5% per year. Meanwhile, data volumes exploded:
      deep learning models doubled in size every 3.4 months.</p>

      <h4>The GPU Answer</h4>
      <p>GPUs solve this with <strong>massive parallelism</strong>. Instead of 8&ndash;16 fast cores, a modern GPU
      packs <strong>thousands of smaller cores</strong> (e.g., H100 has 16,896 CUDA cores across 132 SMs).
      Each core is slower than a CPU core, but together they deliver 10&ndash;100&times; more throughput for
      parallel workloads.</p>

      <h4>Real-World Impact</h4>
      <p>Training GPT-3 on a single CPU would take <strong>~355 years</strong>. On 1,024 A100 GPUs it took
      ~34 days. Scientific simulations, video encoding, cryptography, and real-time ray tracing all
      follow the same pattern: problems with <em>independent, repeating computations</em> map naturally
      to the GPU&rsquo;s architecture.</p>
    `,
    insight:
      "GPUs trade latency (slow per-thread) for throughput (millions of threads). The key is keeping ALL those threads busy with useful work.",
  },
  {
    num: 2,
    title: "CUDA Programming Model",
    tag: "Basics",
    tagClass: "badge-green",
    text: `
      <h4>Host vs. Device</h4>
      <p>CUDA splits execution between the <strong>host</strong> (CPU + system RAM) and the
      <strong>device</strong> (GPU + HBM/GDDR). You write ordinary C/C++ on the host and offload
      parallel work to the device via <em>kernels</em>.</p>

      <h4>Kernels &amp; the <code>__global__</code> Qualifier</h4>
      <p>A kernel is a function decorated with <code>__global__</code>. It runs on the GPU but is
      <em>launched</em> from the CPU. Every thread executes the same kernel code &mdash; this is the
      <strong>SPMD</strong> (Single Program, Multiple Data) model.</p>

      <h4>Launch Syntax</h4>
      <p>Kernels are launched with the triple-chevron syntax:
      <code>kernel&lt;&lt;&lt;gridDim, blockDim&gt;&gt;&gt;(args)</code>.
      <code>gridDim</code> sets the number of blocks; <code>blockDim</code> sets the threads per block.
      Together they determine total parallelism.</p>
    `,
    insight:
      "The golden rule: thread N works on element N. Use threadIdx.x + blockIdx.x * blockDim.x as your universal element index.",
  },
  {
    num: 3,
    title: "Threads, Warps & Blocks",
    tag: "Thread Hierarchy",
    tagClass: "badge-orange",
    text: `
      <h4>Thread &mdash; The Scalar Unit</h4>
      <p>Each CUDA thread is a single lane of execution with its own registers and program counter.
      Threads are the finest granularity of work.</p>

      <h4>Warp &mdash; 32 Threads in Lock-Step</h4>
      <p>The hardware groups every 32 consecutive threads into a <strong>warp</strong>. All threads in a
      warp execute the <em>same instruction</em> at the same time (SIMT). Warps are the true unit of
      scheduling and execution.</p>

      <h4>Block &mdash; Up to 1,024 Threads</h4>
      <p>A block is a programmer-defined group of threads (max 1,024) that share
      <strong>shared memory</strong> and can synchronize via <code>__syncthreads()</code>.
      Blocks are independent &mdash; they can run in any order on any SM.</p>

      <h4>Grid &mdash; All Blocks</h4>
      <p>The grid is the collection of all blocks launched by a single kernel call. Grid dimensions
      can be 1D, 2D, or 3D, matching the shape of your data.</p>
    `,
    insight:
      "Always think in warps. If your block has 256 threads, that is 8 warps. Make sure all 32 threads in a warp do useful work \u2014 idle threads waste the warp slot.",
  },
  {
    num: 4,
    title: "Streaming Multiprocessors (SMs)",
    tag: "Hardware",
    tagClass: "badge-purple",
    text: `
      <h4>The SM as a Compute Engine</h4>
      <p>Each SM contains CUDA cores, tensor cores, warp schedulers, a register file, shared memory,
      and L1 cache. The <strong>Giga Thread Engine</strong> distributes blocks to SMs at launch;
      once assigned, a block lives on that SM until completion.</p>

      <h4>Latency Hiding</h4>
      <p>An SM can hold many more warps than it executes per cycle. When a warp stalls on a memory
      fetch (~400 cycles for HBM), the warp scheduler <em>instantly</em> switches to another ready
      warp &mdash; zero-cost context switching. This is how GPUs hide memory latency without caches
      as large as CPUs.</p>

      <h4>Occupancy</h4>
      <p>Occupancy = active warps / maximum warps per SM. Higher occupancy means more warps available
      to hide latency. It depends on registers per thread, shared memory per block, and block size.
      Use <code>cudaOccupancyMaxPotentialBlockSize</code> to find the optimal launch configuration.</p>
    `,
    insight:
      "An SM can run up to 64 warps at once on H100. The warp scheduler hides memory latency (~400 cycles) by keeping a pool of ready warps \u2014 this is why you want high occupancy for memory-bound kernels.",
  },
  {
    num: 5,
    title: "Global Memory & Coalescing",
    tag: "Memory",
    tagClass: "badge-cyan",
    text: `
      <h4>The Memory Bottleneck</h4>
      <p>Global memory (HBM) has enormous bandwidth (e.g., 3.35 TB/s on H100) but high latency
      (~400 cycles). Most CUDA kernels are <strong>memory-bound</strong>, not compute-bound.
      Optimizing memory access patterns is usually the single biggest performance win.</p>

      <h4>The Coalescing Rule</h4>
      <p>When all 32 threads in a warp access <em>consecutive</em> addresses, the hardware merges
      (coalesces) those 32 requests into a minimal number of 128-byte cache-line transactions.
      Coalesced access can be <strong>10&ndash;20&times; faster</strong> than scattered access.</p>

      <h4>Practical Tip</h4>
      <p>For a 2D array stored in row-major order, adjacent threads (<code>threadIdx.x</code>) should
      access adjacent columns &mdash; the <em>fastest-varying dimension</em>. If your kernel iterates
      over rows with <code>threadIdx.x</code>, you get coalesced reads. If it iterates over columns,
      you don&rsquo;t.</p>
    `,
    insight:
      "Non-coalesced memory access is one of the most common CUDA performance killers. Always check: does my threadIdx.x map to the fastest-varying dimension of my data?",
  },
  {
    num: 6,
    title: "Shared Memory & Tiling",
    tag: "Memory",
    tagClass: "badge-green",
    text: `
      <h4>Shared Memory: The Programmer&rsquo;s Cache</h4>
      <p>Shared memory is a small (up to 228 KB per SM on H100), low-latency (~20&ndash;30 cycles)
      scratchpad accessible by all threads in a block. Unlike L1/L2, <em>you</em> control what goes
      in and out. It is ideal for data reused across multiple threads.</p>

      <h4>The Tiling Pattern</h4>
      <p>Tiling is the most important shared-memory pattern. The idea: load a <em>tile</em> of data
      from global memory into shared memory, compute on it, then load the next tile. For matrix
      multiply, a 32&times;32 tile reduces global memory traffic by <strong>32&times;</strong>.</p>

      <h4><code>__syncthreads()</code></h4>
      <p>After loading data into shared memory, all threads must synchronize before reading it.
      <code>__syncthreads()</code> is a block-level barrier: every thread in the block waits until
      all threads reach the barrier. Forgetting this leads to subtle, data-dependent race conditions.</p>
    `,
    insight:
      "The tiling pattern is THE most important CUDA optimization technique. A 32\u00d732 tile reduces global memory traffic by 32\u00d7. Nearly every high-performance CUDA kernel uses it.",
  },
  {
    num: 7,
    title: "Warp Divergence",
    tag: "Pitfalls",
    tagClass: "badge-orange",
    text: `
      <h4>SIMT Divergence</h4>
      <p>Because all 32 threads in a warp share one instruction pointer, an <code>if/else</code>
      causes <strong>divergence</strong>: the warp executes the <code>if</code> branch first (masking
      off <code>else</code> threads), then the <code>else</code> branch (masking off <code>if</code>
      threads). Both branches run serially, wasting up to 50% of throughput.</p>

      <h4>The Cost</h4>
      <p>Divergence is proportional to the number of unique branch paths within a warp.
      A 4-way switch in a 32-thread warp could reduce effective throughput to 25%.
      Nested divergence compounds the penalty.</p>

      <h4>How to Avoid It</h4>
      <p>Restructure data or computation so threads within the same warp take the same branch.
      Common strategies: sort data by category before launching, use predication instead of branching,
      or partition work across warps so each warp handles a uniform task.</p>
    `,
    insight:
      "Warp divergence can silently kill your kernel performance. If you see low SM utilization in Nsight Compute, check for branch divergence.",
  },
  {
    num: 8,
    title: "Putting It All Together",
    tag: "Best Practices",
    tagClass: "badge-purple",
    text: `
      <h4>The Optimization Hierarchy</h4>
      <p>Optimize in this order for maximum impact:</p>
      <ol>
        <li><strong>Algorithm level</strong> &mdash; reduce total work (O(n log n) vs O(n&sup2;))</li>
        <li><strong>Memory level</strong> &mdash; coalescing, shared memory tiling, minimize transfers</li>
        <li><strong>Occupancy level</strong> &mdash; tune block size, register usage, shared memory</li>
        <li><strong>Instruction level</strong> &mdash; intrinsics, FMA, minimize divergence</li>
        <li><strong>Micro level</strong> &mdash; loop unrolling, pragma unroll, ILP</li>
      </ol>

      <h4>The Profiler is Your Best Friend</h4>
      <p><strong>Nsight Compute</strong> shows per-kernel metrics: roofline position, memory throughput,
      warp stall reasons, occupancy limiters. <strong>Nsight Systems</strong> shows the timeline across
      CPU and GPU, revealing gaps, sync stalls, and overlap opportunities.</p>
      <p>Always profile before optimizing. A kernel optimized in the wrong area gives near-zero
      improvement.</p>
    `,
    insight:
      "Profile first, optimize second. A kernel optimized in the wrong area gives near-zero improvement. Nsight Compute\u2019s roofline view instantly shows whether you are memory-bound or compute-bound.",
  },
];
