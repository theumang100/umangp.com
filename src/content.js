export const profile = {
  name: "Umang Patel",
  github: "https://github.com/theumang100",
  githubHandle: "theumang100",
  linkedin: "https://www.linkedin.com/in/umangpatel100/",
  x: "https://x.com/oomangpatel",
  xHandle: "@oomangpatel",
  site: "https://umangp.com",
  intro:
    "This website is a reflection of my portfolio. It is a place to showcase the projects I build and the write-ups and blog walkthroughs behind them.",
};

// The only repositories shown on the site.
// Descriptions are the repo description or the author's README, not rewritten claims.
export const projects = [
  {
    name: "llm-from-scratch",
    title: "LLM From Scratch",
    url: "https://github.com/theumang100/llm-from-scratch",
    languages: ["Python"],
    description:
      "A GPT-style language model implemented in PyTorch, written as a study companion to Sebastian Raschka's Build a Large Language Model (From Scratch). It includes a BPE tokenizer, causal multi-head attention, a pretraining loop, loading the published OpenAI GPT-2 124M weights, spam classification and instruction fine-tuning, LoRA, and tests with CI.",
    walkthrough: "/blog/llm-from-scratch",
  },
  {
    name: "object_detection_with_voice_alert",
    title: "Object Detection with Voice Alert",
    url: "https://github.com/theumang100/object_detection_with_voice_alert",
    languages: ["Java"],
    description: "Android app for detecting object and gives voice alert.",
    walkthrough: "/blog/object-detection-voice-alert",
  },
  {
    name: "BackgroundAnimation-AR",
    title: "AR Background Animation",
    url: "https://github.com/theumang100/BackgroundAnimation-AR",
    languages: [],
    description: "Created the AR effect for background changing for facebook Devpost hackathon.",
  },
  {
    name: "file-storage-system",
    title: "File Storage System",
    url: "https://github.com/theumang100/file-storage-system",
    languages: ["C"],
    description:
      "Concurrent userspace block storage engine for Linux, with a sharded LRU cache, written in C.",
    walkthrough: "/blog/file-storage-system",
  },
];

export const nav = [
  { href: "/#projects", hash: "#projects", id: "projects", label: "Projects" },
  { href: "/blog", id: "blog", label: "Blog" },
  { href: "/#contact", hash: "#contact", id: "contact", label: "Contact" },
];
