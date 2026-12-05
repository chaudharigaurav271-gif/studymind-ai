import {
  KnowledgeMapGraph,
  QuizAttempt,
  SmartNote,
  SmartQuizQuestion,
  StudyActivity,
  StudyMaterial,
  TeachTopic,
  TopicPerformance,
  WeeklyStudyDay,
} from "@/types/study";

export const SAMPLE_WEEKLY_STUDY: WeeklyStudyDay[] = [
  { day: "Mon", hours: 2.4, topics: 2 },
  { day: "Tue", hours: 3.1, topics: 3 },
  { day: "Wed", hours: 1.8, topics: 1 },
  { day: "Thu", hours: 4.0, topics: 4 },
  { day: "Fri", hours: 2.9, topics: 2 },
  { day: "Sat", hours: 3.6, topics: 3 },
  { day: "Sun", hours: 2.2, topics: 2 },
];

export const SAMPLE_MATERIALS: StudyMaterial[] = [
  {
    id: "mat-1",
    title: "Neural Networks & Backpropagation Lecture",
    sourceType: "pdf",
    subject: "Machine Learning",
    fileName: "CS229_Backpropagation_Notes.pdf",
    fileSize: "2.4 MB",
    wordCount: 4820,
    addedAt: "Sample • 2 days ago",
    isDemoSample: true,
  },
  {
    id: "mat-2",
    title: "Cellular Respiration & ATP Synthesis",
    sourceType: "pptx",
    subject: "Molecular Biology",
    fileName: "Bio104_Week6_Metabolism.pptx",
    fileSize: "5.1 MB",
    wordCount: 3150,
    addedAt: "Sample • 4 days ago",
    isDemoSample: true,
  },
  {
    id: "mat-3",
    title: "Monetary Policy & Interest Rate Transmission",
    sourceType: "youtube",
    subject: "Macroeconomics",
    url: "https://www.youtube.com/watch?v=sample-macro-policy",
    wordCount: 2640,
    addedAt: "Sample • 5 days ago",
    isDemoSample: true,
  },
  {
    id: "mat-4",
    title: "Transformer Attention Mechanism Summary",
    sourceType: "docx",
    subject: "Machine Learning",
    fileName: "Attention_Is_All_You_Need_Review.docx",
    fileSize: "940 KB",
    wordCount: 1980,
    addedAt: "Sample • 1 week ago",
    isDemoSample: true,
  },
];

export const SAMPLE_SMART_NOTES: SmartNote[] = [
  {
    id: "note-1",
    title: "Backpropagation & Gradient Descent",
    subject: "Machine Learning",
    sourceLabel: "Sample PDF • CS229_Backpropagation_Notes.pdf",
    readTime: "7 min read",
    updatedAt: "Sample Demo Dataset",
    isSampleData: true,
    summary:
      "Backpropagation applies the chain rule of calculus recursively from the output layer back to the input layer to compute how each weight contributes to the overall loss. Those gradients are then used by an optimizer such as Gradient Descent or Adam to iteratively reduce prediction error.",
    definitions: [
      {
        id: "def-1",
        term: "Chain Rule",
        definition:
          "A calculus rule used to compute the derivative of composite functions, allowing error signals to flow backward layer by layer.",
        tag: "Core Math",
      },
      {
        id: "def-2",
        term: "Loss Function",
        definition:
          "A scalar objective function (such as Cross-Entropy or MSE) measuring how far model predictions are from ground-truth targets.",
        tag: "Optimization",
      },
      {
        id: "def-3",
        term: "Learning Rate (η)",
        definition:
          "A hyperparameter controlling the step size taken in the opposite direction of the gradient during each weight update.",
        tag: "Hyperparameter",
      },
      {
        id: "def-4",
        term: "Vanishing Gradient",
        definition:
          "A phenomenon where gradients shrink exponentially across deep layers, slowing or stalling weight updates in earlier layers.",
        tag: "Pitfall",
      },
    ],
    keyPoints: [
      {
        id: "kp-1",
        title: "Forward Pass Stores Intermediate Activations",
        detail:
          "Every layer caches its pre-activation and post-activation values during the forward pass so the backward pass can evaluate local derivatives efficiently.",
      },
      {
        id: "kp-2",
        title: "Local Gradient × Upstream Gradient",
        detail:
          "At each node or layer, the incoming error gradient from the next layer is multiplied by the local derivative of the operation.",
      },
      {
        id: "kp-3",
        title: "ReLU Mitigates Saturation",
        detail:
          "Unlike Sigmoid or Tanh, ReLU maintains a constant derivative of 1 for positive inputs, helping gradients propagate deeper without shrinking toward zero.",
      },
      {
        id: "kp-4",
        title: "Batch Normalization Stabilizes Training",
        detail:
          "Normalizing intermediate activations across mini-batches keeps gradients well-scaled and allows higher learning rates.",
      },
    ],
    examples: [
      {
        id: "ex-1",
        title: "Two-Layer Linear Weight Update",
        scenario:
          "Suppose prediction ŷ = 0.8, target y = 1.0, and squared error L = ½(ŷ − y)². The output gradient ∂L/∂ŷ = -0.2.",
        takeaway:
          "With learning rate η = 0.1 and hidden activation h = 0.5, the weight gradient is -0.1, so the weight increases by +0.01 to move ŷ closer to 1.0.",
      },
      {
        id: "ex-2",
        title: "Why Learning Rate Too High Diverges",
        scenario:
          "Setting η = 1.5 on a steep quadratic valley causes each update to overshoot the minimum to the opposite wall with larger error.",
        takeaway:
          "Learning rate warmup and cosine decay help prevent early divergence while allowing fine convergence near the minimum.",
      },
    ],
  },
  {
    id: "note-2",
    title: "Cellular Respiration & Oxidative Phosphorylation",
    subject: "Molecular Biology",
    sourceLabel: "Sample PPTX • Bio104_Week6_Metabolism.pptx",
    readTime: "6 min read",
    updatedAt: "Sample Demo Dataset",
    isSampleData: true,
    summary:
      "Cellular respiration harvests chemical energy from glucose across four linked stages: Glycolysis, Pyruvate Oxidation, the Citric Acid Cycle, and Oxidative Phosphorylation. Most ATP is produced in the inner mitochondrial membrane via a proton gradient powering ATP synthase.",
    definitions: [
      {
        id: "def-b1",
        term: "Glycolysis",
        definition:
          "An anaerobic 10-step cytosolic pathway breaking 1 glucose molecule into 2 pyruvate, 2 net ATP, and 2 NADH.",
        tag: "Stage 1",
      },
      {
        id: "def-b2",
        term: "NADH & FADH₂",
        definition:
          "High-energy electron carriers that shuttle electrons from catabolic pathways to the mitochondrial electron transport chain.",
        tag: "Coenzymes",
      },
      {
        id: "def-b3",
        term: "Chemiosmosis",
        definition:
          "The movement of protons (H⁺) down their electrochemical gradient across the inner mitochondrial membrane through ATP synthase.",
        tag: "Bioenergetics",
      },
    ],
    keyPoints: [
      {
        id: "kp-b1",
        title: "Oxygen Is the Final Electron Acceptor",
        detail:
          "At Complex IV, O₂ accepts electrons and combines with protons to form H₂O; without oxygen, the electron transport chain backs up.",
      },
      {
        id: "kp-b2",
        title: "Citric Acid Cycle Generates Electron Carriers",
        detail:
          "Per glucose (2 acetyl-CoA turns), the cycle yields 6 NADH, 2 FADH₂, 2 GTP/ATP, and releases 4 CO₂.",
      },
      {
        id: "kp-b3",
        title: "Substrate-Level vs. Oxidative Phosphorylation",
        detail:
          "Glycolysis and the Citric Acid Cycle make small amounts of ATP directly via enzyme transfer, whereas the proton motive force generates ~26–28 ATP.",
      },
    ],
    examples: [
      {
        id: "ex-b1",
        title: "Fermentation Backup Under Low Oxygen",
        scenario:
          "During intense sprinting, muscle cells run low on O₂ and convert pyruvate into lactate to regenerate NAD⁺.",
        takeaway:
          "Regenerating NAD⁺ keeps glycolysis running for quick ATP production even when oxidative phosphorylation pauses.",
      },
    ],
  },
  {
    id: "note-3",
    title: "Monetary Policy & Interest Rate Transmission",
    subject: "Macroeconomics",
    sourceLabel: "Sample YouTube • Central Banking Explained",
    readTime: "5 min read",
    updatedAt: "Sample Demo Dataset",
    isSampleData: true,
    summary:
      "Central banks influence aggregate demand and inflation by adjusting short-term policy interest rates and liquidity operations. Rate changes ripple through borrowing costs, asset valuations, exchange rates, and inflation expectations with a time lag.",
    definitions: [
      {
        id: "def-m1",
        term: "Policy Rate",
        definition:
          "The benchmark overnight interest rate targeted by a central bank to influence interbank lending and broader credit conditions.",
        tag: "Central Bank",
      },
      {
        id: "def-m2",
        term: "Taylor Rule",
        definition:
          "A monetary policy guideline linking the target nominal interest rate to inflation gaps and output gaps.",
        tag: "Framework",
      },
      {
        id: "def-m3",
        term: "Quantitative Tightening",
        definition:
          "Reducing a central bank's balance sheet by letting bonds mature without reinvestment or selling assets to drain reserve liquidity.",
        tag: "Balance Sheet",
      },
    ],
    keyPoints: [
      {
        id: "kp-m1",
        title: "Long and Variable Lags",
        detail:
          "Policy rate changes typically affect GDP and consumer prices over 3 to 6 quarters as fixed-rate contracts and investment plans reset.",
      },
      {
        id: "kp-m2",
        title: "Real vs. Nominal Interest Rates",
        detail:
          "Borrowing decisions depend primarily on the real interest rate (nominal rate minus expected inflation), not the headline nominal rate alone.",
      },
    ],
    examples: [
      {
        id: "ex-m1",
        title: "25 bps Rate Hike Transmission",
        scenario:
          "When the central bank raises the overnight rate by 0.25%, commercial banks raise mortgage and corporate credit spreads, cooling housing and capital spending.",
        takeaway:
          "Slower aggregate demand eases upward pressure on wages and prices over subsequent quarters.",
      },
    ],
  },
];

export const SAMPLE_KNOWLEDGE_MAPS: KnowledgeMapGraph[] = [
  {
    id: "map-ml",
    subject: "Machine Learning",
    mainTopic: "Neural Network Training",
    subtitle: "Sample interactive concept graph showing how core training mechanisms connect.",
    nodes: [
      {
        id: "n-core",
        label: "Neural Network Training",
        role: "core",
        mastery: "medium",
        x: 500,
        y: 290,
        description:
          "Iterative optimization loop combining forward prediction, loss evaluation, backpropagation, and parameter updates.",
        keyTerms: ["Forward Pass", "Loss", "Backprop", "Optimizer"],
        connections: ["n-forward", "n-loss", "n-backprop", "n-optim", "n-reg"],
      },
      {
        id: "n-forward",
        label: "Forward Propagation",
        role: "subtopic",
        mastery: "strong",
        x: 220,
        y: 135,
        description:
          "Computes layer-by-layer affine transformations and nonlinear activations to produce model predictions.",
        keyTerms: ["Matrix Multiply", "Bias", "ReLU", "Softmax"],
        connections: ["n-core", "n-act"],
      },
      {
        id: "n-act",
        label: "Activation Functions",
        role: "concept",
        mastery: "strong",
        x: 110,
        y: 305,
        description:
          "Nonlinear mappings like ReLU, GELU, and Sigmoid enabling networks to learn non-linear decision boundaries.",
        keyTerms: ["ReLU", "GELU", "Non-linearity"],
        connections: ["n-forward"],
      },
      {
        id: "n-loss",
        label: "Loss Functions",
        role: "subtopic",
        mastery: "strong",
        x: 500,
        y: 85,
        description:
          "Quantifies prediction error using Cross-Entropy for classification or MSE for continuous regression.",
        keyTerms: ["Cross-Entropy", "MSE", "Logits"],
        connections: ["n-core"],
      },
      {
        id: "n-backprop",
        label: "Backpropagation",
        role: "subtopic",
        mastery: "weak",
        x: 780,
        y: 135,
        description:
          "Applies the chain rule backward through the computation graph to compute exact parameter gradients.",
        keyTerms: ["Chain Rule", "Jacobian", "Vanishing Gradients"],
        connections: ["n-core", "n-chain"],
      },
      {
        id: "n-chain",
        label: "Chain Rule & Gradients",
        role: "concept",
        mastery: "weak",
        x: 880,
        y: 315,
        description:
          "Decomposes nested derivatives into local products; sensitive to weight initialization and activation saturation.",
        keyTerms: ["Partial Derivatives", "Gradient Clipping"],
        connections: ["n-backprop"],
      },
      {
        id: "n-optim",
        label: "Optimizers (SGD / Adam)",
        role: "subtopic",
        mastery: "medium",
        x: 730,
        y: 485,
        description:
          "Updates model weights using gradients, momentum, and adaptive per-parameter learning rates.",
        keyTerms: ["Learning Rate", "Momentum", "AdamW"],
        connections: ["n-core"],
      },
      {
        id: "n-reg",
        label: "Regularization",
        role: "subtopic",
        mastery: "weak",
        x: 265,
        y: 485,
        description:
          "Prevents overfitting via Dropout, Weight Decay (L2), Early Stopping, and Data Augmentation.",
        keyTerms: ["Dropout", "L2 Penalty", "Generalization"],
        connections: ["n-core"],
      },
    ],
  },
  {
    id: "map-bio",
    subject: "Molecular Biology",
    mainTopic: "Cellular Respiration",
    subtitle: "Sample metabolic pathway map linking glucose breakdown to ATP synthesis.",
    nodes: [
      {
        id: "b-core",
        label: "Cellular Respiration",
        role: "core",
        mastery: "medium",
        x: 500,
        y: 290,
        description:
          "Catabolic harvest of energy from glucose across cytosolic and mitochondrial compartments.",
        keyTerms: ["ATP", "Redox", "Glucose"],
        connections: ["b-gly", "b-pyr", "b-krebs", "b-etc"],
      },
      {
        id: "b-gly",
        label: "Glycolysis",
        role: "subtopic",
        mastery: "strong",
        x: 205,
        y: 145,
        description:
          "Cytosolic conversion of 6-carbon glucose into two 3-carbon pyruvate molecules with net 2 ATP.",
        keyTerms: ["Hexokinase", "PFK-1", "Pyruvate"],
        connections: ["b-core", "b-ferm"],
      },
      {
        id: "b-ferm",
        label: "Anaerobic Fermentation",
        role: "concept",
        mastery: "strong",
        x: 130,
        y: 375,
        description:
          "Regenerates NAD⁺ from NADH when oxygen is scarce, forming lactate or ethanol.",
        keyTerms: ["NAD⁺ Recycling", "Lactate"],
        connections: ["b-gly"],
      },
      {
        id: "b-pyr",
        label: "Pyruvate Oxidation",
        role: "subtopic",
        mastery: "medium",
        x: 500,
        y: 90,
        description:
          "Links glycolysis to the mitochondrial matrix by converting pyruvate into Acetyl-CoA.",
        keyTerms: ["Acetyl-CoA", "CO₂ Release", "PDH Complex"],
        connections: ["b-core"],
      },
      {
        id: "b-krebs",
        label: "Citric Acid Cycle",
        role: "subtopic",
        mastery: "weak",
        x: 795,
        y: 145,
        description:
          "Cyclic oxidation of Acetyl-CoA producing high-energy NADH and FADH₂ electron carriers.",
        keyTerms: ["Oxaloacetate", "NADH", "FADH₂"],
        connections: ["b-core"],
      },
      {
        id: "b-etc",
        label: "Oxidative Phosphorylation",
        role: "subtopic",
        mastery: "weak",
        x: 745,
        y: 470,
        description:
          "Uses the electron transport chain and ATP synthase chemiosmosis to generate ~26–28 ATP.",
        keyTerms: ["Proton Gradient", "ATP Synthase", "O₂ Acceptor"],
        connections: ["b-core"],
      },
    ],
  },
];

export const SAMPLE_TOPICS_PERFORMANCE: TopicPerformance[] = [
  {
    id: "perf-1",
    topic: "Forward Propagation & Activations",
    subject: "Machine Learning",
    level: "strong",
    masteryScore: 91,
    recallRate: 94,
    sessionsCount: 6,
    lastPracticed: "Sample • Yesterday",
    recommendedAction: "Maintain with quick spaced review in 5 days.",
    relatedNoteId: "note-1",
    teachTopicId: "teach-backprop",
  },
  {
    id: "perf-2",
    topic: "Glycolysis & Anaerobic Pathways",
    subject: "Molecular Biology",
    level: "strong",
    masteryScore: 88,
    recallRate: 89,
    sessionsCount: 5,
    lastPracticed: "Sample • 2 days ago",
    recommendedAction: "Strong grasp of enzyme steps; link to Citric Acid Cycle.",
    relatedNoteId: "note-2",
    teachTopicId: "teach-chemiosmosis",
  },
  {
    id: "perf-3",
    topic: "Loss Functions & Cross-Entropy",
    subject: "Machine Learning",
    level: "strong",
    masteryScore: 84,
    recallRate: 86,
    sessionsCount: 4,
    lastPracticed: "Sample • 3 days ago",
    recommendedAction: "Review numerical stability in Softmax + Cross-Entropy.",
    relatedNoteId: "note-1",
    teachTopicId: "teach-backprop",
  },
  {
    id: "perf-4",
    topic: "Optimizers: Momentum & AdamW",
    subject: "Machine Learning",
    level: "medium",
    masteryScore: 69,
    recallRate: 71,
    sessionsCount: 3,
    lastPracticed: "Sample • 4 days ago",
    recommendedAction: "Compare decoupled weight decay vs L2 regularization.",
    relatedNoteId: "note-1",
    teachTopicId: "teach-backprop",
  },
  {
    id: "perf-5",
    topic: "Monetary Policy Transmission Lags",
    subject: "Macroeconomics",
    level: "medium",
    masteryScore: 64,
    recallRate: 67,
    sessionsCount: 3,
    lastPracticed: "Sample • 5 days ago",
    recommendedAction: "Practice explaining real vs. nominal rate effects.",
    relatedNoteId: "note-3",
    teachTopicId: "teach-monetary",
  },
  {
    id: "perf-6",
    topic: "Backpropagation Chain Rule",
    subject: "Machine Learning",
    level: "weak",
    masteryScore: 43,
    recallRate: 48,
    sessionsCount: 2,
    lastPracticed: "Sample • 6 days ago",
    recommendedAction: "Trace local vs upstream gradients in Teach Me Mode.",
    relatedNoteId: "note-1",
    teachTopicId: "teach-backprop",
  },
  {
    id: "perf-7",
    topic: "Chemiosmosis & Proton Motive Force",
    subject: "Molecular Biology",
    level: "weak",
    masteryScore: 39,
    recallRate: 42,
    sessionsCount: 1,
    lastPracticed: "Sample • 1 week ago",
    recommendedAction: "Re-read ATP synthase mechanism and explain in your own words.",
    relatedNoteId: "note-2",
    teachTopicId: "teach-chemiosmosis",
  },
  {
    id: "perf-8",
    topic: "Dropout & L2 Regularization Math",
    subject: "Machine Learning",
    level: "weak",
    masteryScore: 47,
    recallRate: 51,
    sessionsCount: 2,
    lastPracticed: "Sample • 1 week ago",
    recommendedAction: "Review inverted dropout scaling during inference vs training.",
    relatedNoteId: "note-1",
    teachTopicId: "teach-backprop",
  },
];

export const SAMPLE_TEACH_TOPICS: TeachTopic[] = [
  {
    id: "teach-backprop",
    topic: "Backpropagation & Gradient Descent",
    subject: "Machine Learning",
    promptQuestion:
      "Explain how a neural network learns from a wrong prediction during training. Mention how errors move backward and how weights are updated.",
    sampleStudentAttempt:
      "After the network makes a prediction in the forward pass, we measure the error using a loss function. Then backpropagation uses the chain rule to compute gradients for each weight from the output layer back toward the input layer. Finally, gradient descent updates each weight in the opposite direction of its gradient scaled by the learning rate.",
    expectedConcepts: [
      { id: "c1", label: "Loss Function", keywords: ["loss", "error", "cost"] },
      { id: "c2", label: "Chain Rule", keywords: ["chain rule", "derivative", "partial"] },
      { id: "c3", label: "Backward Error Flow", keywords: ["backward", "backprop", "output layer"] },
      { id: "c4", label: "Gradient Descent Update", keywords: ["gradient", "update", "weights", "opposite"] },
      { id: "c5", label: "Learning Rate", keywords: ["learning rate", "step size", "eta"] },
    ],
    sampleFeedback: {
      overallImpression:
        "Clear high-level explanation covering the forward-loss-backward-update cycle concisely.",
      strengths: [
        "Accurately connects the loss function to backward gradient computation.",
        "Correctly notes that weights move in the opposite direction of the gradient.",
        "Includes the role of learning rate in controlling step size.",
      ],
      improvements: [
        "Mention that intermediate activations from the forward pass must be cached to compute local derivatives.",
        "Explain what happens if the learning rate is too large (overshooting) or too small (slow convergence).",
        "Briefly note the vanishing gradient risk when activation derivatives are very small.",
      ],
      followUpPrompt:
        "What would happen to earlier layers if every hidden layer used a saturated sigmoid activation during backpropagation?",
    },
  },
  {
    id: "teach-chemiosmosis",
    topic: "Chemiosmosis & ATP Synthesis",
    subject: "Molecular Biology",
    promptQuestion:
      "In your own words, explain how NADH and FADH₂ lead to ATP production inside mitochondria, including the role of oxygen.",
    sampleStudentAttempt:
      "NADH and FADH2 drop off electrons at the electron transport chain in the inner mitochondrial membrane. As electrons pass through protein complexes, protons are pumped into the intermembrane space, creating a proton gradient. Protons flow back through ATP synthase by chemiosmosis to turn ADP into ATP, while oxygen acts as the final electron acceptor to form water.",
    expectedConcepts: [
      { id: "b1", label: "Electron Carriers (NADH/FADH₂)", keywords: ["nadh", "fadh", "electron"] },
      { id: "b2", label: "Proton Gradient", keywords: ["proton", "gradient", "h+", "intermembrane"] },
      { id: "b3", label: "ATP Synthase", keywords: ["atp synthase", "synthase"] },
      { id: "b4", label: "Chemiosmosis", keywords: ["chemiosmosis", "flow back", "electrochemical"] },
      { id: "b5", label: "Oxygen as Final Acceptor", keywords: ["oxygen", "o2", "water", "final"] },
    ],
    sampleFeedback: {
      overallImpression:
        "Well-structured biological narrative connecting electron transport to proton-driven ATP synthesis.",
      strengths: [
        "Correctly locates the process at the inner mitochondrial membrane.",
        "Identifies the proton gradient as the energy intermediate between electron flow and ATP synthesis.",
        "Accurately states oxygen's role as the terminal electron acceptor.",
      ],
      improvements: [
        "Distinguish why NADH yields slightly more ATP than FADH₂ (Complex I vs Complex II entry point).",
        "Note that without oxygen, the entire chain stalls and the cell falls back to fermentation.",
      ],
      followUpPrompt:
        "If an uncoupler protein makes the inner mitochondrial membrane leaky to protons, what happens to oxygen consumption and ATP output?",
    },
  },
  {
    id: "teach-monetary",
    topic: "Monetary Policy Transmission",
    subject: "Macroeconomics",
    promptQuestion:
      "Explain how a central bank raising its policy interest rate affects inflation and economic activity over time.",
    sampleStudentAttempt:
      "When a central bank raises its policy rate, commercial borrowing becomes more expensive, so businesses invest less and households slow down big purchases. This reduces aggregate demand and cools inflation, though it takes several quarters because of policy lags.",
    expectedConcepts: [
      { id: "m1", label: "Policy Rate Hike", keywords: ["policy rate", "interest rate", "central bank"] },
      { id: "m2", label: "Borrowing & Credit Costs", keywords: ["borrowing", "credit", "mortgage", "expensive"] },
      { id: "m3", label: "Aggregate Demand", keywords: ["demand", "spending", "investment"] },
      { id: "m4", label: "Inflation Expectations / Real Rate", keywords: ["real rate", "inflation", "expectations"] },
      { id: "m5", label: "Transmission Lag", keywords: ["lag", "quarters", "time"] },
    ],
    sampleFeedback: {
      overallImpression:
        "Solid intuitive explanation of tightening credit conditions and demand cooling.",
      strengths: [
        "Links policy rates directly to business investment and household spending.",
        "Recognizes time lags in monetary transmission.",
      ],
      improvements: [
        "Explain the difference between nominal interest rates and real interest rates.",
        "Mention the exchange-rate channel: higher domestic rates can strengthen the currency and lower import prices.",
      ],
      followUpPrompt:
        "Why might a 5% nominal interest rate still feel accommodative if expected inflation is 6%?",
    },
  },
];

export const SAMPLE_RECENT_ACTIVITY: StudyActivity[] = [
  {
    id: "act-1",
    title: "Reviewed Backpropagation Smart Notes",
    category: "notes",
    subject: "Machine Learning",
    durationLabel: "25 min",
    timestamp: "Sample • Today, 9:40 AM",
  },
  {
    id: "act-2",
    title: "Detected Weakness in Chemiosmosis",
    category: "weakness",
    subject: "Molecular Biology",
    durationLabel: "12 min",
    timestamp: "Sample • Yesterday",
  },
  {
    id: "act-3",
    title: "Explored Neural Network Knowledge Map",
    category: "map",
    subject: "Machine Learning",
    durationLabel: "18 min",
    timestamp: "Sample • 2 days ago",
  },
  {
    id: "act-4",
    title: "Practiced Teach Me Mode: Monetary Policy",
    category: "teach",
    subject: "Macroeconomics",
    durationLabel: "15 min",
    timestamp: "Sample • 3 days ago",
  },
  {
    id: "act-5",
    title: "Added Sample PPTX: Bio104 Week 6",
    category: "upload",
    subject: "Molecular Biology",
    durationLabel: "5 min",
    timestamp: "Sample • 4 days ago",
  },
];

export const SAMPLE_QUIZ_QUESTIONS: SmartQuizQuestion[] = [
  // Backpropagation & Gradient Descent
  {
    id: "q-bp-1",
    topicId: "teach-backprop",
    conceptTag: "Chain Rule",
    question:
      "Which calculus rule lets backpropagation pass error signals backward layer by layer?",
    options: [
      "The Product Rule of integration",
      "The Chain Rule of derivatives",
      "Bayes' Theorem",
      "L'Hôpital's Rule",
    ],
    correctIndex: 1,
    explanation:
      "Backpropagation multiplies local derivatives by upstream gradients using the chain rule.",
  },
  {
    id: "q-bp-2",
    topicId: "teach-backprop",
    conceptTag: "Learning Rate",
    question:
      "What usually happens if your learning rate (η) is set way too high?",
    options: [
      "Training slows down safely without overshooting",
      "Weights jump past the minimum and the loss can diverge",
      "The network automatically switches to AdamW",
      "Gradients become permanently equal to zero",
    ],
    correctIndex: 1,
    explanation:
      "Too large a learning rate takes oversized steps across the loss valley, causing oscillation or divergence.",
  },
  {
    id: "q-bp-3",
    topicId: "teach-backprop",
    conceptTag: "Vanishing Gradient",
    question:
      "Why does ReLU often help deep networks train better than Sigmoid?",
    options: [
      "ReLU keeps a constant slope of 1 for positive inputs instead of squashing gradients",
      "ReLU removes the need for a loss function",
      "ReLU doubles the number of training examples",
      "ReLU only runs during inference",
    ],
    correctIndex: 0,
    explanation:
      "Sigmoid derivatives shrink near 0 at high/low inputs, causing vanishing gradients across many layers.",
  },
  {
    id: "q-bp-4",
    topicId: "teach-backprop",
    conceptTag: "Forward Cache",
    question:
      "Why does the forward pass store intermediate layer activations?",
    options: [
      "To display them on the dashboard",
      "So the backward pass can compute local derivatives at each layer",
      "To compress the dataset file size",
      "Because optimizers cannot read weights directly",
    ],
    correctIndex: 1,
    explanation:
      "Local gradients depend on each layer's inputs/activations recorded during the forward pass.",
  },

  // Chemiosmosis & ATP Synthesis
  {
    id: "q-bio-1",
    topicId: "teach-chemiosmosis",
    conceptTag: "Oxygen as Final Acceptor",
    question:
      "What is oxygen's exact job at the end of the electron transport chain?",
    options: [
      "It breaks glucose into pyruvate in the cytosol",
      "It acts as the final electron acceptor and combines with protons to form water",
      "It pumps ATP directly out of the nucleus",
      "It converts CO₂ back into NADH",
    ],
    correctIndex: 1,
    explanation:
      "At Complex IV, O₂ accepts low-energy electrons and H⁺ to form H₂O, keeping the chain flowing.",
  },
  {
    id: "q-bio-2",
    topicId: "teach-chemiosmosis",
    conceptTag: "Chemiosmosis",
    question:
      "What directly powers ATP synthase to make ATP during oxidative phosphorylation?",
    options: [
      "Protons (H⁺) flowing down their gradient across the inner mitochondrial membrane",
      "Sunlight hitting mitochondrial DNA",
      "Glucose diffusing directly into ATP synthase",
      "Lactate fermentation in the cytoplasm",
    ],
    correctIndex: 0,
    explanation:
      "The proton motive force drives H⁺ back through ATP synthase like water turning a turbine.",
  },
  {
    id: "q-bio-3",
    topicId: "teach-chemiosmosis",
    conceptTag: "Electron Carriers",
    question:
      "Which molecules carry high-energy electrons from Glycolysis and the Citric Acid Cycle to the chain?",
    options: [
      "Pyruvate and Lactate",
      "NADH and FADH₂",
      "ADP and AMP",
      "Hexokinase and Oxygen",
    ],
    correctIndex: 1,
    explanation:
      "NADH and FADH₂ donate high-energy electrons to Complexes I and II.",
  },

  // Monetary Policy Transmission
  {
    id: "q-mac-1",
    topicId: "teach-monetary",
    conceptTag: "Real vs. Nominal Rates",
    question:
      "Which interest rate matters most for real borrowing and investment decisions?",
    options: [
      "The nominal rate minus expected inflation (the real interest rate)",
      "Only the printed bank fee",
      "Last decade's exchange rate",
      "The headline nominal rate multiplied by GDP",
    ],
    correctIndex: 0,
    explanation:
      "Borrowers care about the real cost of borrowing after accounting for expected inflation.",
  },
  {
    id: "q-mac-2",
    topicId: "teach-monetary",
    conceptTag: "Transmission Lag",
    question:
      "How quickly do central bank policy rate hikes usually affect overall inflation?",
    options: [
      "Within 24 hours",
      "Over 3 to 6 quarters (with time lags)",
      "Exactly 7 days later",
      "They never affect borrowing costs",
    ],
    correctIndex: 1,
    explanation:
      "Fixed-rate contracts and spending plans adjust gradually over several quarters.",
  },
  {
    id: "q-mac-3",
    topicId: "teach-monetary",
    conceptTag: "Aggregate Demand",
    question:
      "When borrowing becomes more expensive after a rate hike, what happens to aggregate demand?",
    options: [
      "Households and businesses usually slow down spending and investment",
      "Mortgage rates immediately fall to zero",
      "Consumer spending doubles automatically",
      "Commercial banks stop holding reserves",
    ],
    correctIndex: 0,
    explanation:
      "Higher borrowing costs cool housing, business investment, and aggregate demand.",
  },
];

export const SAMPLE_INITIAL_QUIZ_ATTEMPTS: QuizAttempt[] = [
  {
    id: "quiz-sample-1",
    topicId: "teach-backprop",
    topicTitle: "Backpropagation & Gradient Descent",
    subject: "Machine Learning",
    score: 2,
    total: 4,
    missedConcepts: ["Chain Rule", "Vanishing Gradient"],
    completedAt: "Sample • Yesterday",
    isSample: true,
  },
];
