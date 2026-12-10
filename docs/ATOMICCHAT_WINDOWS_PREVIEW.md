# Strata AtomicChat Preview for Windows x64

Extract the entire ZIP, then open **Strata-AtomicChat.exe**. This is an unsigned portable preview, not the upstream installer. It uses a separate profile and leaves the original Strata installation alone.

In Models, choose **Use model files I have**, enter the full path of the AtomicChat **Qwen4-35B-A3B AD-Q4_K_M** GGUF (or the folder holding both published parts), then **Use as my own build → Prepare and load**. The original GGUF stays in place. Allow about 30 GB of temporary/output room in the preview's model-data drive; the first run may fetch the official Strata NVIDIA engine. No model weights are bundled.

This preview targets NVIDIA CUDA, text-only with a default 128K context (131,072 tokens). On the import page or under **Models → Conversation context**, select 4K–256K. An already loaded model must be unloaded and loaded again. The prior preview’s unmodified 4K setting moves to 128K on next load; a manually changed context is preserved. Changing context reuses the prepared model, without another import. The actual context after load is reported by the engine. MTP, vision, and Loop are disabled for this model. The Windows build smoke test checks startup and the bundled UI/Control, not CUDA inference. Report model-preparation or load errors with the visible details.
