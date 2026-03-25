export type GpuSpec = {
  id: string;
  name: string;
  arch: string;
  desc: string;
  sm: number;
  cudaCores: number;
  coresPerSM: number;
  warpSchedulers: number;
  tensorCores: number;
  memory: string;
  memBW: string;
  l2: string;
  sharedMemPerSM: string;
  regFile: string;
  fp32: string;
  fp16: string;
  int8: string;
  maxWarpsPerSM: number;
  maxBlocksPerSM: number;
  maxThreadsPerBlock: number;
  year: number;
  tdp: string;
  process: string;
  color: string;
};

export type KernelSpec = {
  id: string;
  name: string;
  desc: string;
  code: string;
  note: string;
  ai: number;
  dim: string;
  optTips: string[];
  perf: { occupancy: number; memUtil: number; compUtil: number; l2Hit: number };
};

export type MemoryType = {
  name: string;
  scope: string;
  size: string;
  latency: string;
  bw: string;
  color: string;
  pct: number;
  desc: string;
  tips: string;
  example: string;
};

export const GPUS: Record<string, GpuSpec> = {
  h100: {
    id: "h100",
    name: "NVIDIA H100 SXM5",
    arch: "Hopper Architecture · GH100",
    desc: "NVIDIA's data-center flagship for AI/HPC. Introduces FP8 Tensor Cores, NVLink 4.0, 4th-gen NVSwitch, and Confidential Computing. Designed for LLM training at scale.",
    sm: 132, cudaCores: 16896, coresPerSM: 128, warpSchedulers: 4,
    tensorCores: 528, memory: "80 GB HBM3", memBW: "3.35 TB/s",
    l2: "50 MB", sharedMemPerSM: "228 KB", regFile: "65536 per SM",
    fp32: "67 TFLOPS", fp16: "1979 TFLOPS", int8: "3958 TOPS",
    maxWarpsPerSM: 64, maxBlocksPerSM: 32, maxThreadsPerBlock: 1024,
    year: 2022, tdp: "700W", process: "TSMC 4N",
    color: "#00d4ff",
  },
  a100: {
    id: "a100",
    name: "NVIDIA A100 SXM4",
    arch: "Ampere Architecture · GA100",
    desc: "Previous-gen data-center GPU, widely deployed in cloud AI. Features 3rd-gen Tensor Cores, MIG (Multi-Instance GPU), NVLink 3.0, and improved sparsity support.",
    sm: 108, cudaCores: 6912, coresPerSM: 64, warpSchedulers: 4,
    tensorCores: 432, memory: "80 GB HBM2e", memBW: "2.0 TB/s",
    l2: "40 MB", sharedMemPerSM: "164 KB", regFile: "65536 per SM",
    fp32: "19.5 TFLOPS", fp16: "312 TFLOPS", int8: "624 TOPS",
    maxWarpsPerSM: 64, maxBlocksPerSM: 32, maxThreadsPerBlock: 1024,
    year: 2020, tdp: "400W", process: "Samsung 7nm",
    color: "#76ff03",
  },
  rtx4090: {
    id: "rtx4090",
    name: "NVIDIA RTX 4090",
    arch: "Ada Lovelace · AD102",
    desc: "Consumer flagship GPU. Features 4th-gen Tensor Cores (FP8), 3rd-gen RT Cores, DLSS 3 with Frame Generation, and AV1 encode. Excellent for local AI inference.",
    sm: 128, cudaCores: 16384, coresPerSM: 128, warpSchedulers: 4,
    tensorCores: 512, memory: "24 GB GDDR6X", memBW: "1.008 TB/s",
    l2: "72 MB", sharedMemPerSM: "100 KB", regFile: "65536 per SM",
    fp32: "82.6 TFLOPS", fp16: "165.2 TFLOPS", int8: "660.6 TOPS",
    maxWarpsPerSM: 48, maxBlocksPerSM: 24, maxThreadsPerBlock: 1024,
    year: 2022, tdp: "450W", process: "TSMC 4N",
    color: "#ff6b35",
  },
  rtx3090: {
    id: "rtx3090",
    name: "NVIDIA RTX 3090",
    arch: "Ampere Architecture · GA102",
    desc: "Previous-gen consumer top GPU. Popular for ML research due to 24GB VRAM. Features 2nd-gen RT Cores, 3rd-gen Tensor Cores (TF32/BF16), and strong double-precision.",
    sm: 82, cudaCores: 10496, coresPerSM: 128, warpSchedulers: 4,
    tensorCores: 328, memory: "24 GB GDDR6X", memBW: "936 GB/s",
    l2: "6 MB", sharedMemPerSM: "100 KB", regFile: "65536 per SM",
    fp32: "35.6 TFLOPS", fp16: "71 TFLOPS", int8: "284 TOPS",
    maxWarpsPerSM: 48, maxBlocksPerSM: 16, maxThreadsPerBlock: 1024,
    year: 2020, tdp: "350W", process: "Samsung 8nm",
    color: "#c084fc",
  },
};

export const KERNELS: Record<string, KernelSpec> = {
  vecadd: {
    id: "vecadd",
    name: "Vector Addition",
    desc: "Simplest GPU kernel — embarrassingly parallel. Each thread computes one output element. Memory-bound.",
    code: `// Vector Addition: C[i] = A[i] + B[i]
__global__ void vecAdd(float* A, float* B, float* C, int N) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < N) {
        C[i] = A[i] + B[i];  // 1 FLOP, 3 memory ops
    }
}

// Launch: 1D grid, 1D blocks of 256 threads
int blocks = (N + 255) / 256;
vecAdd<<<blocks, 256>>>(d_A, d_B, d_C, N);`,
    note: "Arithmetic Intensity = 1/12 FLOP/byte (1 ADD, 2 reads + 1 write × 4 bytes). Purely memory-bound. Optimal when memory accesses are coalesced.",
    ai: 0.083, dim: "1D",
    optTips: ["Use 256 or 512 threads/block", "Ensure coalesced memory access (stride-1)", "Use float4 loads to increase memory transaction width", "Consider vectorized loads: reinterpret as float4"],
    perf: { occupancy: 0.85, memUtil: 0.92, compUtil: 0.12, l2Hit: 0.2 },
  },
  matadd: {
    id: "matadd",
    name: "Matrix Addition",
    desc: "Element-wise matrix addition using 2D thread blocks. Maps naturally to 2D data.",
    code: `// Matrix Addition: C[r][c] = A[r][c] + B[r][c]
__global__ void matAdd(float* A, float* B, float* C, int M, int N) {
    int col = blockIdx.x * blockDim.x + threadIdx.x;
    int row = blockIdx.y * blockDim.y + threadIdx.y;
    if (row < M && col < N) {
        int idx = row * N + col;
        C[idx] = A[idx] + B[idx]; // row-major layout
    }
}

// Launch: 2D grid & blocks
dim3 threads(16, 16); // 256 threads/block
dim3 blocks((N+15)/16, (M+15)/16);
matAdd<<<blocks, threads>>>(d_A, d_B, d_C, M, N);`,
    note: "2D thread mapping makes index calculation intuitive. threadIdx.x maps to columns (varies fastest) ensuring coalesced access in row-major C arrays.",
    ai: 0.083, dim: "2D",
    optTips: ["Use 16×16 or 32×8 thread blocks", "Ensure inner dimension (x) maps to matrix columns for coalescing", "Pad matrix dimensions to multiples of 32", "Consider float4 loads for 2× memory bandwidth"],
    perf: { occupancy: 0.80, memUtil: 0.88, compUtil: 0.10, l2Hit: 0.25 },
  },
  matmul: {
    id: "matmul",
    name: "Matrix Multiplication",
    desc: "C = A × B. The canonical GPU optimization example. Showcases shared memory tiling to reduce global memory traffic.",
    code: `#define TILE 32
__global__ void matMul(float* A, float* B, float* C, int N) {
    __shared__ float As[TILE][TILE], Bs[TILE][TILE];
    int row = blockIdx.y*TILE + threadIdx.y;
    int col = blockIdx.x*TILE + threadIdx.x;
    float sum = 0.0f;
    for (int t = 0; t < N/TILE; t++) {
        As[threadIdx.y][threadIdx.x] = A[row*N + t*TILE + threadIdx.x];
        Bs[threadIdx.y][threadIdx.x] = B[(t*TILE + threadIdx.y)*N + col];
        __syncthreads(); // wait for all loads
        for (int k = 0; k < TILE; k++)
            sum += As[threadIdx.y][k] * Bs[k][threadIdx.x];
        __syncthreads(); // wait before next tile
    }
    C[row*N + col] = sum;
}`,
    note: "Arithmetic Intensity = TILE/2 FLOP/byte (2N² FLOPs, 2N² bytes loaded but reused TILE times). A 32×32 tile gives AI = 16 — near compute-bound on modern GPUs.",
    ai: 16, dim: "2D",
    optTips: ["Use 32×32 tiles in shared memory", "Double-buffer tiles to overlap compute & memory", "Use Tensor Cores via WMMA for 10-30× speedup", "Unroll inner loop with #pragma unroll", "Consider cuBLAS for production (hand-tuned assembly)"],
    perf: { occupancy: 0.75, memUtil: 0.45, compUtil: 0.88, l2Hit: 0.75 },
  },
};

export const MEMORY_TYPES: MemoryType[] = [
  {
    name: "Registers", scope: "Per Thread", size: "65536 × 4B/SM", latency: "1 cycle", bw: "~20 TB/s", color: "#ff6b35", pct: 95,
    desc: "Fastest storage on the GPU — on-chip, zero-latency. Each thread has up to 255 private 32-bit registers. The register file is physically distributed across the SM.",
    tips: "Minimize register usage to maximize occupancy. Use __launch_bounds__ to give the compiler register budget hints. Avoid arrays in registers — they may be placed in local memory.",
    example: "float a = ...; // stored in register\nfloat b = a * 2.0f; // all register ops — 1 cycle",
  },
  {
    name: "Shared Memory / L1", scope: "Per Block (SM)", size: "48–228 KB/SM", latency: "~4 cycles", bw: "~20 TB/s", color: "#76ff03", pct: 88,
    desc: "On-chip SRAM shared by all threads in a block. Explicitly managed by the programmer. Physically the same chip area as L1 cache — configurable split. Use for inter-thread communication and data reuse.",
    tips: "Avoid bank conflicts (32 banks, 4-byte wide). Pad shared arrays by 1 to prevent conflicts. Always __syncthreads() after writing before reading.",
    example: "__shared__ float tile[32][32]; // 4KB\ntile[ty][tx] = global[...]; // load once\n__syncthreads();\nval = tile[tx][ty]; // reuse many times",
  },
  {
    name: "L2 Cache", scope: "Whole GPU", size: "6–72 MB", latency: "~40 cycles", bw: "~4 TB/s", color: "#fbbf24", pct: 70,
    desc: "Shared last-level on-chip cache. All SMs share this. Automatically managed by hardware. L2 is crucial for reuse across blocks and for reducing global memory traffic.",
    tips: "Access patterns with spatial locality improve L2 hit rate. On H100/A100, use cudaAccessPolicyWindow to give hints to the L2 replacement policy for streaming vs. persisting data.",
    example: "// Temporal locality helps L2\nfor (int i = 0; i < K; i++)\n  result += A[row*K+i] * B[i*N+col];\n// A row reused N times — fits L2 if small",
  },
  {
    name: "Global Memory", scope: "Whole GPU", size: "24–80 GB", latency: "400–800 cycles", bw: "1–3.35 TB/s", color: "#60a5fa", pct: 50,
    desc: "Main GPU memory (HBM3/GDDR6X). Largest but slowest on-chip-relative. All host data is staged here via cudaMemcpy. The primary optimization target — most kernels are global-memory-bound.",
    tips: "Always access in coalesced 128-byte transactions. Use __ldg() for read-only data (routes through texture cache). Avoid non-uniform/random access patterns.",
    example: "__global__ void kernel(float* A) {\n  int i = blockIdx.x*blockDim.x + threadIdx.x;\n  float val = A[i]; // coalesced if stride-1\n}",
  },
  {
    name: "Constant Memory", scope: "Whole GPU (read-only)", size: "64 KB total, 8 KB cached/SM", latency: "1 cycle (cache hit)", bw: "Very high (broadcast)", color: "#a78bfa", pct: 78,
    desc: "Read-only memory with hardware broadcast: when all threads in a warp read the same address, it's served in 1 cycle (1 read). Stored in DRAM but cached per-SM.",
    tips: "Ideal for kernel parameters, lookup tables, and transformation matrices used by all threads. Declare with __constant__. Only the host can write to it.",
    example: "__constant__ float filter[64]; // in GPU constant mem\nhost: cudaMemcpyToSymbol(filter, h_filter, 64*4);\nkernel: float v = filter[k]; // 1 cycle if all warps\n        // read same k → broadcast",
  },
  {
    name: "Texture / Surface Memory", scope: "Whole GPU (read-only)", size: "Backed by global mem", latency: "~100 cycles (miss)", bw: "Cached, 2D-optimized", color: "#f472b6", pct: 62,
    desc: "Uses dedicated hardware cache optimized for 2D spatial locality. If thread (x,y) accesses location (x+1,y) or (x,y+1), it's likely cached. Also provides free interpolation and boundary clamping.",
    tips: "Use for 2D image processing, stencil operations, and any access pattern with 2D locality. Modern GPUs often use __ldg() instead of texture objects for simpler code.",
    example: "cudaTextureObject_t tex;\n__global__ void kernel(cudaTextureObject_t t) {\n  float v = tex2D<float>(t, x, y); // bilinear\n}",
  },
];

export const GPU_LIST = Object.keys(GPUS);
export const KERNEL_LIST = Object.keys(KERNELS);

export function hexToRgb(hex: string): string {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1], 16)},${parseInt(r[2], 16)},${parseInt(r[3], 16)}` : "100,100,100";
}
