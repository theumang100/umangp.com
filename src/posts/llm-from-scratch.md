---
title: "Inside llm-from-scratch"
date: "2026-12-30"
repo: "https://github.com/theumang100/llm-from-scratch"
excerpt: "A GPT-style language model in PyTorch, written as a study companion to Sebastian Raschka's Build a Large Language Model (From Scratch)."
---

This walkthrough is based on the public repo [llm-from-scratch](https://github.com/theumang100/llm-from-scratch): the README, `pyproject.toml`, the package modules under `src/llm_from_scratch/`, the scripts, and the tests. It does not add results that those files do not show.

The README says the repository is an original implementation written as a study companion to Sebastian Raschka, *Build a Large Language Model (From Scratch)* (Manning, 2025). The book is the guide for the architecture and the order of the stages. The book is not included, and its text is not copied here.

## Package layout

The installable package lives in `src/llm_from_scratch/`, one module per stage. Console scripts are `llm-pretrain`, `llm-generate`, `llm-load-gpt2`, `llm-finetune-classifier`, and `llm-finetune-instruct`. Python 3.10 or newer is required. Runtime dependencies are `torch`, `tiktoken`, and `safetensors`.

`pick_device` uses CUDA when it is available, then Apple MPS, then CPU. `--device cpu` forces the CPU. The README says the tests and the smoke configs are meant to run on CPU.

Corpora, GPT-2 weights, and checkpoints are downloaded or written at runtime under `data/cache/` and `checkpoints/`. Both paths are gitignored.

## Tokenization and windows

`GPT2Tokenizer` wraps tiktoken's `gpt2` encoding. The vocabulary size is 50,257, including the end-of-text marker `<|endoftext|>`, which is used as both a separator and a pad.

`SlidingWindowDataset` walks one token stream and pairs each window with the same tokens shifted one position to the right. The target at every index is the next token. `split_token_stream` cuts that stream so both the train and validation sides can form at least one window.

Token ids become the sum of a learned token embedding and a learned position embedding, then dropout. `sinusoidal_position_encoding` is present so the two position schemes can be compared. The model itself uses the learned tables.

## Attention

`attention.py` keeps the pieces separate. `scaled_dot_product_attention` divides scores by the square root of the head dimension, optionally fills masked pairs with `-inf`, applies softmax, and optionally drops weights. The causal mask is true above the diagonal: position `i` may not read positions after `i`.

`MultiHeadAttention` projects the input once for query, key, and value, splits across heads, attends in parallel, concatenates, and mixes with an output projection. Dropout is applied to the attention weights. A sequence longer than the configured context length is rejected.

A model trained from scratch leaves query, key, and value biases off (`qkv_bias=False`). Loading the published GPT-2 weights requires those biases.

## Model architecture

Each transformer block is pre-norm: layer norm, causal multi-head attention, dropout, residual add, then layer norm, feed-forward, dropout, and another residual add. The feed-forward expands to four times the embedding width, applies GELU, and projects back.

`LayerNorm` uses the population variance (divide by N, not N-1). `GELU` is the tanh approximation, not the erf form. The README says the published GPT-2 checkpoint was trained with that tanh form.

A final layer norm sits in front of a linear vocabulary projection with no bias. `tie_embeddings` shares the token embedding and that output projection, which is what GPT-2 does.

Linear and embedding weights are initialized from a Gaussian with standard deviation 0.02. Residual output projections are scaled by `1/sqrt(2 * n_layers)`.

`gpt2_config` implements the published GPT-2 sizes, all with context length 1024 and dropout 0.1:

- 124M: embedding 768, 12 heads, 12 layers
- 355M: embedding 1024, 16 heads, 24 layers
- 774M: embedding 1280, 20 heads, 36 layers
- 1558M: embedding 1600, 25 heads, 48 layers

`tiny_config` is the CPU smoke model: vocabulary 50,257, context 32, embedding 32, 4 heads, 2 layers, dropout 0, and no QKV bias.

## Training and generation

`sequence_loss` is mean cross-entropy of next-token logits. Targets equal to `-100` are ignored. Perplexity is `exp(loss)`, reported as infinity when the loss is above 50. The optimizer is AdamW over the unique trainable parameters, default weight decay 0.1. Gradients are clipped at 1.0 unless that clip is turned off.

`run_training` records a step-0 baseline, then trains and evaluates every `eval_every` steps. Reported losses are averages in eval mode, so dropout does not move the numbers.

Generation keeps only the last context window. Temperature at 0 is greedy argmax. A positive temperature divides the logits before softmax. `top_k` keeps only the largest k logits. When every row samples the end-of-text id, generation stops and that id is not appended.

## Pretraining smoke run

`python scripts/pretrain.py` downloads Charlotte Perkins Gilman's *The Yellow Wallpaper* (1892), Project Gutenberg ebook 1952, and keeps the first 20,000 characters. If every mirror fails, it uses a short excerpt bundled in the package.

One CPU run recorded in the README produced 3,242,752 parameters, 4,842 train tokens, 539 validation tokens, and stride 16. Step 0 training loss was 10.813, near `ln(50257) ≈ 10.82`. After 40 steps the training loss was 9.085. The README calls that learning, not fluency. Greedy decoding from the prompt `It is very seldom` emitted newlines. A temperature 0.8, top-k 40 sample reused words from the story and was still not English.

## Published GPT-2 weights

`scripts/load_gpt2.py` downloads the safetensors release of OpenAI's GPT-2 checkpoint from Hugging Face `openai-community/gpt2` (about 548 MB for 124M) and copies it into this model. Attention and MLP kernels are stored as Conv1D weights of shape `(in_features, out_features)` and are transposed into `nn.Linear` weights. The fused QKV matrix is split into query, key, and value, in that order. Loading the 124M checkpoint ties the token embedding and the output projection. The README reports 124,439,808 parameters.

A CPU greedy run, 30 new tokens, prompt `Every effort moves you`, continued with `forward.` and then repeated a sentence. The README treats that repetition as the decoder, not a loading error. The same weights with temperature 0.8, top-k 40, 40 new tokens, and seed 0 produced a longer continuation that did not immediately repeat.

Larger GPT-2 sizes can be selected with `--size` / `--gpt2`. The README says they were not downloaded in that run.

## Classification and instruction fine-tuning

`scripts/finetune_classifier.py` downloads the UCI SMS Spam Collection (5,574 messages, labels ham and spam), pads each message on the right, and trains a linear head on the last token. With a causal mask, the last position can attend to the whole window.

A CPU smoke test on a random tiny model, not on GPT-2, used the first 240 messages. The majority baseline on the train split was 0.845. Validation accuracy stayed at 0.870, and the spam-like probe `Win a free prize now, click this link` was classified as ham. The README says this checks the training path. It is not a trained spam filter.

`data/sample_instructions.json` is a small original Alpaca-style file. The loss is applied to the response tokens and the first end-of-text token. Prompt tokens and extra padding are ignored. A 14-step CPU smoke run on the tiny model moved the loss; validation lexical F1 and exact match were 0.000 on 3 examples. The README says the model did not learn the responses from a random initialization.

LoRA wraps the attention query and value projections. The update is `(alpha / rank) B A`, with `B` starting at zero. A rank-4 smoke run trained 1,024 parameters across 4 adapters. Loss did not improve.

## Tests

`python -m pytest` is the suite. The README reports 48 tests, all passing on CPU in about 1.4 seconds in that environment. They cover attention shapes and the causal mask, GELU and layer norm, parameter counts, the sliding-window shift, greedy and top-k decoding, a training loop that reduces loss, checkpoint round-trip, GPT-2 weight mapping against a fake state dict, the SMS parser, instruction-target masking, and LoRA merge equality.

GitHub Actions installs the CPU PyTorch wheel and runs the same suite on Ubuntu.

## Limitations

The README lists these limits. The tiny pretraining run is a smoke test. GPT-2 124M was loaded and sampled, not fine-tuned in that run. The SMS and instruction smoke tests show that the loops run; they do not show a quality gain over a majority-class or empty baseline. Weights are the Hugging Face safetensors conversion of OpenAI's published GPT-2 checkpoint. The instruction metric is lexical overlap, not a preference score. Training text, the SMS zip, and model weights are fetched when the scripts run.
