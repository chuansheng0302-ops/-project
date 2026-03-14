export const stageOptions = [
  { id: 'beginner', label: '入门期' },
  { id: 'reproduction', label: '复现期' },
  { id: 'proposal', label: '开题期' },
  { id: 'survey', label: '综述期' }
];

export const papers = [
  {
    id: 'simple-baselines',
    title: 'Simple Baselines for Human Pose Estimation and Tracking',
    venue: 'ECCV',
    year: 2018,
    authors: ['Bin Xiao', 'Haiping Wu', 'Yichen Wei'],
    tags: ['人体姿态估计', 'Top-down', 'Baseline'],
    keywords: ['人体姿态估计', 'pose estimation', 'baseline', 'top-down', 'COCO', 'MPII'],
    baseScore: 87,
    difficultyLevel: 1,
    readingTime: '25 min',
    openSource: '是',
    datasets: ['COCO', 'MPII', 'PoseTrack'],
    suitableFor: ['baseline', '方法借鉴'],
    route: {
      id: 'cnn-topdown',
      label: '经典 CNN Top-down 路线',
      description: '先检测人，再用热图预测关键点，是姿态估计最容易建立直觉的一条主线。'
    },
    positioning: {
      role: '经典 baseline',
      fieldLine: '这篇论文属于 top-down 热图回归路线，是很多后续方法默认会对比的起点。',
      differentFromOthers: '它最不一样的地方不是更复杂，而是把结构压到足够简单后，依然做出了很强结果。'
    },
    understanding: {
      problem: '作者想回答一个很直接的问题：人体姿态估计到底需不需要很复杂的 head，还是简单结构就已经足够强。',
      method: '方法主线很直接：先用 ResNet 提特征，再用反卷积逐步恢复分辨率，最后输出关键点热图。',
      evidence: '实验说明简单的热图回归基线已经足够强，而且复现成本低，适合作为很多研究和工程项目的起点。',
      coreIdea: '用极简的 top-down 热图回归结构建立强基线。',
      biggestAdvantage: '结构简单，资料多，最容易跑通。',
      tradeoff: '上限不如后续高分辨率或 Transformer 路线。'
    },
    designMotivation: [
      '作者的核心动机不是再加模块，而是先把问题压缩到最清晰的形式，看看一个干净的热图回归基线能做到什么程度。',
      '如果简单模型已经很强，那么后续方法的改进才更有解释力，否则很难判断复杂模块到底值不值得。'
    ],
    experimentQuestions: [
      {
        question: '简单 head 是否已经足够强？',
        setup: '和同时期常见姿态估计方法在 COCO、MPII 上对比。',
        takeaway: '结果证明简单架构也能拿到很强的关键点精度，说明复杂 head 不是性能提升的唯一来源。'
      },
      {
        question: '网络深度和输入分辨率会怎么影响结果？',
        setup: '比较 ResNet-50/101/152 与不同输入尺寸。',
        takeaway: '更深 backbone 和更高分辨率通常能继续涨点，但计算成本也同步上升。'
      },
      {
        question: '这条路线适不适合做后续工作的 baseline？',
        setup: '看它是否稳定、易复现、是否被后续论文大量引用。',
        takeaway: '答案是适合，它很快成为 top-down 路线最常见的基准之一。'
      }
    ],
    taskFit: [
      { label: '入门论文', recommended: true, reason: '概念少、主线直，最容易建立 top-down + heatmap 的基本直觉。 ' },
      { label: 'baseline', recommended: true, reason: '结构干净、开源成熟，适合先跑通第一版系统。' },
      { label: '快速复现', recommended: true, reason: '复现门槛低，社区资料多，调参空间相对可控。' },
      { label: '相关工作', recommended: false, reason: '更适合做经典基线引用，而不是近年趋势综述核心。' },
      { label: '工程部署参考', recommended: false, reason: '它偏学术基线，不是专门围绕实时部署设计。' }
    ],
    readingGuide: {
      prerequisites: ['先知道 top-down 姿态估计的基本流程', '理解 heatmap regression 是如何表示关键点位置的'],
      originalFocus: ['先看网络结构图，抓住 ResNet + deconv + heatmap 这条主线', '再看 COCO 主结果表和消融实验，理解作者到底在证明“简单也有效”'],
      followUpQuestions: ['这篇论文到底解决了什么问题？', '为什么简单结构还能做得这么强？', '它和 HRNet 相比到底差在哪？'],
      glossary: [
        { term: 'Heatmap regression', explanation: '把每个关键点位置表示成一张概率热图，而不是直接回归坐标。' },
        { term: 'Deconv', explanation: '反卷积层，用来逐步恢复空间分辨率，让热图更细。' },
        { term: 'Top-down', explanation: '先做人体检测，再在每个人框内做关键点预测。' }
      ]
    },
    summary: {
      oneLiner: '这篇论文用极简的 heatmap head 做人体姿态估计，是经典 top-down baseline。',
      abstractZh: '作者用 ResNet 提取特征，再用反卷积层恢复空间分辨率，最后输出关键点热图。它的价值不在复杂模块，而在于给出了一个强而稳定的基线。',
      innovations: [
        '让 pose head 超级简单，降低了复现门槛。',
        '证明简单 heatmap regression 也能做出很强的结果。',
        '成为后续许多 top-down 方法的对比起点。'
      ],
      methodSteps: ['输入单人框图像', 'ResNet backbone 提取特征', 'deconv layers 恢复分辨率', '预测关键点 heatmaps', '从热图中解码关键点坐标'],
      experiments: ['在 COCO 和 MPII 上都有很强的表现。', '结构简单，训练和复现成本都较低。', '非常适合做第一个 baseline。'],
      strengths: ['结构简单', '复现容易', '社区基线强'],
      weaknesses: ['细粒度表达一般', '上限不如后续方法'],
      stageAdvice: {
        beginner: '非常适合入门期阅读。',
        reproduction: '非常适合复现期，可以作为第一个复现对象。',
        proposal: '适合补 baseline 背景，但创新性不是重点。',
        survey: '适合写 related work 时作为经典基线引用。'
      },
      noteFocus: '先掌握 top-down + heatmap 这条基本路线。'
    }
  },
  {
    id: 'hrnet',
    title: 'Deep High-Resolution Representation Learning for Human Pose Estimation',
    venue: 'CVPR',
    year: 2019,
    authors: ['Ke Sun', 'Bin Xiao', 'Dong Liu'],
    tags: ['人体姿态估计', 'High-Resolution', 'Baseline'],
    keywords: ['人体姿态估计', 'HRNet', '高分辨率', 'baseline', 'COCO', 'MPII'],
    baseScore: 91,
    difficultyLevel: 2,
    readingTime: '35 min',
    openSource: '是',
    datasets: ['COCO', 'MPII', 'PoseTrack'],
    suitableFor: ['baseline', '方法借鉴', 'related work'],
    route: {
      id: 'cnn-topdown',
      label: '经典 CNN Top-down 路线',
      description: '同样属于 top-down 路线，但把重点放在高分辨率表示和多尺度融合。'
    },
    positioning: {
      role: '高精度强 baseline',
      fieldLine: '这篇论文是高分辨率 CNN 路线的代表作，常被当作姿态估计中的精度基线。',
      differentFromOthers: '它最不一样的地方是从头到尾都保留高分辨率分支，而不是最后才上采样。'
    },
    understanding: {
      problem: '作者要解决的是：为什么传统 backbone 会在下采样后丢失关键点定位所需的细节信息。',
      method: '方法上同时维护高低分辨率分支，让它们持续交换信息，高分辨率分支始终在线。',
      evidence: '实验表明这种表示对关键点定位非常有效，HRNet 很快成为高精度 pose backbone 的默认选择。',
      coreIdea: '全程保持高分辨率表示，再做多尺度融合。',
      biggestAdvantage: '定位更准，细节保留更好。',
      tradeoff: '结构和实现明显比 Simple Baselines 更复杂。'
    },
    designMotivation: [
      '关键点定位非常依赖空间细节，如果 backbone 在早期不断下采样，后面再恢复分辨率会损失很多精确信息。',
      '因此作者选择让高分辨率分支始终存在，再让多尺度特征持续交互，兼顾语义和定位。'
    ],
    experimentQuestions: [
      {
        question: '持续保持高分辨率到底有没有必要？',
        setup: '对比传统先降采样再上采样的 backbone。',
        takeaway: '结果说明高分辨率表示确实显著提升关键点定位精度。'
      },
      {
        question: '多尺度特征交互是否能带来稳定收益？',
        setup: '比较不同分支融合方式和网络深度。',
        takeaway: '持续的信息交换比单次融合更有效，能兼顾语义和细节。'
      },
      {
        question: '它适不适合作为高精度 baseline？',
        setup: '观察后续论文是否普遍拿 HRNet 作 backbone 或对比对象。',
        takeaway: '非常适合，它几乎成为精度导向姿态估计的默认参照。'
      }
    ],
    taskFit: [
      { label: '入门论文', recommended: false, reason: '适合在 Simple Baselines 之后读，否则一上来会被多分支结构分散注意力。' },
      { label: 'baseline', recommended: true, reason: '如果你追求高精度，这是一条非常成熟的强基线。' },
      { label: '快速复现', recommended: true, reason: '有成熟代码，但实现复杂度高于 Simple Baselines。' },
      { label: '相关工作', recommended: true, reason: '高分辨率表示几乎是姿态估计路线图里绕不开的一环。' },
      { label: '工程部署参考', recommended: false, reason: '精度很强，但并不是优先为速度和部署设计。' }
    ],
    readingGuide: {
      prerequisites: ['先读懂 top-down 基本流程', '知道为什么关键点定位对空间分辨率敏感'],
      originalFocus: ['先看 HRNet 结构图，抓住“高分辨率分支一直保留”这个核心', '再看和其他 backbone 的对比实验，理解收益来自哪里'],
      followUpQuestions: ['为什么高分辨率表示会这么重要？', 'HRNet 和 Simple Baselines 到底差在哪？', '如果做工程部署，HRNet 的代价体现在哪里？'],
      glossary: [
        { term: 'High-resolution representation', explanation: '在网络中持续保留较细的空间特征，而不是最后才恢复分辨率。' },
        { term: 'Multi-scale fusion', explanation: '不同尺度分支之间不断交换信息，让语义和定位同时受益。' },
        { term: 'Keypoint localization', explanation: '不仅要知道有没有关键点，还要把它的位置定得足够准。' }
      ]
    },
    summary: {
      oneLiner: 'HRNet 通过全程保持高分辨率分支，明显提升关键点定位精度。',
      abstractZh: '这篇论文提出了 HRNet，用并行多分辨率分支和持续信息交换保留高分辨率表示。它是人体姿态估计中最经典的 high-resolution baseline 之一。',
      innovations: ['全程保持高分辨率表示。', '多分辨率分支持续交互。', '把 backbone 本身做成了更适合 keypoint localization 的结构。'],
      methodSteps: ['保留高分辨率主分支', '并行加入更低分辨率分支', '反复融合多尺度特征', '输出关键点热图'],
      experiments: ['在 COCO 和 MPII 上表现非常强。', '对精细定位非常有帮助。', '成为后续许多方法的默认主干。'],
      strengths: ['精度强', '影响力大', '很适合做基线'],
      weaknesses: ['结构比 Simple Baseline 更复杂', '速度不是最优'],
      stageAdvice: {
        beginner: '可以读，但建议在 Simple Baselines 之后读。',
        reproduction: '很适合复现期，是高精度 baseline 的核心参考。',
        proposal: '很适合做方法借鉴。',
        survey: '在综述里几乎绕不开。'
      },
      noteFocus: '重点看高分辨率特征为什么对 keypoint localization 重要。'
    }
  },
  {
    id: 'vitpose',
    title: 'ViTPose: Simple Vision Transformer Baselines for Human Pose Estimation',
    venue: 'NeurIPS',
    year: 2022,
    authors: ['Yanjie Li', 'Shoufa Chen', 'Xiaoqi Wang'],
    tags: ['人体姿态估计', 'Transformer', 'Baseline'],
    keywords: ['人体姿态估计', 'ViTPose', 'Transformer', 'baseline', '预训练'],
    baseScore: 88,
    difficultyLevel: 2,
    readingTime: '40 min',
    openSource: '是',
    datasets: ['COCO', 'AP-10K', 'AIC'],
    suitableFor: ['baseline', '方法借鉴', 'related work'],
    route: {
      id: 'transformer',
      label: 'Transformer 路线',
      description: '把 ViT 主干迁移到姿态估计，核心看点是表示能力和可扩展性。'
    },
    positioning: {
      role: 'Transformer baseline',
      fieldLine: '这篇论文代表了姿态估计从 CNN 主干走向 Transformer 主干的一条关键路线。',
      differentFromOthers: '它最不一样的地方是把 Transformer 当成 pose backbone 的核心，而不是做局部模块替换。'
    },
    understanding: {
      problem: '作者要回答的是：Vision Transformer 这种大模型主干，能不能系统性地迁移到姿态估计任务中。',
      method: '方法主线是用 ViT 编码图像 patch，再把 token 特征还原成空间表示，最后用轻量 head 预测关键点热图。',
      evidence: '实验说明 Transformer 路线不仅可行，而且模型越大通常收益越明显，适合和预训练体系结合。',
      coreIdea: '用 ViT 主干建立姿态估计 Transformer baseline。',
      biggestAdvantage: '表示能力强，和大模型、预训练路线更对齐。',
      tradeoff: '更吃算力，也更不适合入门期的第一次复现。'
    },
    designMotivation: [
      '视觉预训练模型越来越强，如果姿态估计还停留在传统 CNN 主干，就很难直接吃到大模型生态带来的好处。',
      '作者希望建立一条足够干净的 Transformer baseline，证明这条路线在姿态估计中也能稳定成立。'
    ],
    experimentQuestions: [
      {
        question: 'Transformer 主干能否稳定迁移到姿态估计？',
        setup: '在多个人体与动物关键点数据集上评估不同规模的 ViTPose。',
        takeaway: '结论是能，而且模型规模变大后性能仍能继续提升。'
      },
      {
        question: '预训练和大模型规模是否真的重要？',
        setup: '比较不同预训练设置和不同模型大小。',
        takeaway: '强预训练与更大模型通常带来更高上限，说明路线具备扩展性。'
      },
      {
        question: '它在路线层面意味着什么？',
        setup: '观察是否为后续大模型姿态估计工作提供统一基线。',
        takeaway: '它成为 Transformer pose baseline 的一个重要起点。'
      }
    ],
    taskFit: [
      { label: '入门论文', recommended: false, reason: '不建议作为第一篇，因为你需要先理解 CNN 路线再看 Transformer 的价值。' },
      { label: 'baseline', recommended: true, reason: '如果你后续方向和预训练或大模型有关，它是很重要的 baseline。' },
      { label: '快速复现', recommended: false, reason: '更吃算力，第一次上手成本高于 CNN baseline。' },
      { label: '相关工作', recommended: true, reason: '写近年方法趋势时，Transformer 路线很值得单独展开。' },
      { label: '工程部署参考', recommended: false, reason: '更偏表示能力和上限，不是部署友好型工作。' }
    ],
    readingGuide: {
      prerequisites: ['先理解 CNN pose backbone 的工作方式', '知道 Transformer patch/token 的基本概念', '了解预训练模型为什么对下游任务重要'],
      originalFocus: ['先看模型主线图，抓住 patch -> token -> spatial map 这条路径', '再看不同模型规模和预训练设置的实验'],
      followUpQuestions: ['Transformer 路线到底比 CNN 多了什么能力？', '为什么 ViTPose 更适合开题期而不是入门期？', '它和 HRNet 相比到底是精度差异还是表示范式差异？'],
      glossary: [
        { term: 'Vision Transformer', explanation: '把图像切成 patch，当成序列送进 Transformer 编码。' },
        { term: 'Patch embedding', explanation: '把图像块映射成 token 向量，作为 Transformer 的输入。' },
        { term: 'Pretraining', explanation: '先在大规模数据上学通用表示，再迁移到姿态估计任务。' }
      ]
    },
    summary: {
      oneLiner: 'ViTPose 把 Vision Transformer 系统性地用到了人体姿态估计 baseline。',
      abstractZh: '论文把 ViT 主干迁移到姿态估计任务中，证明 Transformer 路线在这个任务上也能同时具备高上限和可扩展性。',
      innovations: ['建立了 Transformer pose baseline。', '展示了大视觉预训练模型的迁移能力。', '给后续大模型姿态估计提供了起点。'],
      methodSteps: ['encode image patches with ViT', 'reshape token features to spatial maps', 'predict heatmaps with a lightweight head'],
      experiments: ['在多个数据集上表现很强。', '模型变大后性能继续提升。', '说明 Transformer 路线已经成熟。'],
      strengths: ['可扩展性强', '跟大模型路线对齐', '影响力高'],
      weaknesses: ['对算力更敏感', '入门复现成本较高'],
      stageAdvice: {
        beginner: '不建议作为入门第一篇论文。',
        reproduction: '适合作为第二阶段读物，补齐 Transformer baseline。',
        proposal: '很适合开题期做方法参考。',
        survey: '适合补近年 Transformer 路线。'
      },
      noteFocus: '把它和 HRNet 对比，看 CNN 和 Transformer pose backbone 的差异。'
    }
  },
  {
    id: 'rtmpose',
    title: 'RTMPose: Real-Time Multi-Person Pose Estimation',
    venue: 'OpenMMLab',
    year: 2023,
    authors: ['OpenMMLab Team'],
    tags: ['人体姿态估计', 'Real-time', 'Engineering'],
    keywords: ['人体姿态估计', 'RTMPose', '实时', '工程部署', 'MMPose'],
    baseScore: 84,
    difficultyLevel: 2,
    readingTime: '30 min',
    openSource: '是',
    datasets: ['COCO', 'CrowdPose', 'AIC'],
    suitableFor: ['baseline', '方法借鉴', '数据集参考'],
    route: {
      id: 'real-time',
      label: '实时工程路线',
      description: '围绕速度、部署和工程可用性做整体权衡，更适合 demo 和产品原型。'
    },
    positioning: {
      role: '工程部署参考',
      fieldLine: '它更接近工程优化路线，不是单纯追求学术指标，而是强调速度与可部署性。',
      differentFromOthers: '它最不一样的地方是把“能不能快速跑起来、能不能部署”放到和精度同等重要的位置。'
    },
    understanding: {
      problem: '作者关注的问题不是单纯再提一点精度，而是多人姿态估计怎样更快、更稳、更容易部署到真实场景。',
      method: '方法主线是选择更友好的 backbone，然后围绕输入、head 和后处理一起做时延优化，最后接入成熟工具链。',
      evidence: '实验说明它在实时场景下有不错的精度速度平衡，所以非常适合做 demo 和工程 baseline。',
      coreIdea: '围绕实时部署做系统级优化。',
      biggestAdvantage: '速度快、工程生态成熟、容易跑通 demo。',
      tradeoff: '学术创新不是重点，理论解释也没有学术路线那么强。'
    },
    designMotivation: [
      '很多姿态估计论文在论文表格里很好看，但真正要部署时，速度、依赖、工程复杂度会成为更大的瓶颈。',
      '所以作者把优化对象从“单一模型精度”扩大到整条推理链路，强调真实应用中的可用性。'
    ],
    experimentQuestions: [
      {
        question: '在实时约束下还能保持多少精度？',
        setup: '比较不同模型配置下的速度与精度表现。',
        takeaway: '它在延迟和精度之间取得了比较实用的平衡。'
      },
      {
        question: '这条路线是否适合工程团队快速上线？',
        setup: '看是否有成熟工具链、开源实现和部署支持。',
        takeaway: '非常适合，尤其适合需要快速验证产品原型的团队。'
      },
      {
        question: '它和学术型 baseline 的区别是什么？',
        setup: '对比 HRNet、ViTPose 这类更偏精度与表示能力的工作。',
        takeaway: 'RTMPose 更强调可用性和落地，而不是继续刷新纯学术上限。'
      }
    ],
    taskFit: [
      { label: '入门论文', recommended: true, reason: '如果你偏工程方向，这篇比纯学术路线更能快速建立应用感。' },
      { label: 'baseline', recommended: true, reason: '做产品 demo 或工程原型时，它是非常实用的 baseline。' },
      { label: '快速复现', recommended: true, reason: '开源工具链完整，跑通速度快。' },
      { label: '相关工作', recommended: false, reason: '更适合在工程实践部分提及，而不是学术路线主叙事。' },
      { label: '工程部署参考', recommended: true, reason: '这是它最强的价值点。' }
    ],
    readingGuide: {
      prerequisites: ['先知道多人姿态估计的基本流程', '了解模型部署时常见的速度和资源约束'],
      originalFocus: ['先看整体 pipeline，抓住它不是只改一个模块，而是整条链路一起优化', '再看速度-精度对比实验，判断它为什么适合工程场景'],
      followUpQuestions: ['它为什么比学术 baseline 更适合做 demo？', 'RTMPose 的“工程友好”具体体现在哪？', '如果我更关心论文创新，还值不值得优先读它？'],
      glossary: [
        { term: 'Real-time', explanation: '模型推理速度足够快，能支撑在线场景或低延迟交互。' },
        { term: 'Deployment-friendly', explanation: '不仅能在研究代码里跑，还更容易接到真实工程环境里。' },
        { term: 'Post-process', explanation: '模型输出后还需要做的关键点解码、筛选、关联等步骤。' }
      ]
    },
    summary: {
      oneLiner: 'RTMPose 更偏工程落地，在速度和精度之间做了很好的平衡。',
      abstractZh: '这类工作的重点不只是学术指标，更关心部署效率、开源工程结构和真实应用中的可用性。对做 demo 或产品原型很有参考价值。',
      innovations: ['围绕 real-time deployment 做了整体优化。', '强调工程可复用性。', '适合作为应用开发 baseline。'],
      methodSteps: ['choose a deployment-friendly backbone', 'optimize input, head and post-process for latency', 'integrate with the OpenMMLab toolchain'],
      experiments: ['在实时场景下有很强的综合表现。', '很适合需要尽快跑通 demo 的团队。', '对产品化项目的参考价值高。'],
      strengths: ['工程友好', '速度快', '开源生态好'],
      weaknesses: ['学术创新性不是重点', '更偏实用而非理论'],
      stageAdvice: {
        beginner: '如果你偏工程项目，可以提前读。',
        reproduction: '非常适合复现期，特别是要快速跑通 demo 时。',
        proposal: '可以作为工程 baseline，但开题时最好搭配学术论文一起看。',
        survey: '适合补充近年工程化趋势。'
      },
      noteFocus: '重点不是算法 fancy 程度，而是整个工程系统的可用性。'
    }
  }
];
