import { USER_KEY, capture, flagValue, setFlag, stamped } from './native-user-args.mjs';

export const ATOMICCHAT_DEFAULT_CONTEXT = 131072;
const MAX_CONTEXT = 262144;
const ORIGINAL_ATOMICCHAT_NAME = /^Qwen4-35B-A3B-Uncensored-AD-Q4_K_M(?:-\d{5}-of-\d{5})?\.gguf$/i;

export function isAtomicChatPreview(config) {
  return config?.arch === 'qwen4exp' && (config.atomicchat_preview === true ||
    [config.own_gguf_files?.shard1, config.own_gguf_files?.shard2].some(path =>
      typeof path === 'string' && ORIGINAL_ATOMICCHAT_NAME.test(path.split(/[\\/]/).at(-1))));
}

const contextFlag = '--max-context';
const residentFlag = '--kv-resident';
export const atomicChatSavedContext = config => Number(flagValue(config?.args, contextFlag)) || 0;

/** The first portable version's imported 4K default is not a user choice. */
export function atomicChatLegacyDefault(config) {
  return isAtomicChatPreview(config) && config.atomicchat_preview !== true &&
    config.ui_context_chosen !== true && atomicChatSavedContext(config) === 4096 &&
    !flagValue(config[USER_KEY], contextFlag);
}

export function withAtomicChatContext(config, selected, chosen = false) {
  if (!isAtomicChatPreview(config)) return config;
  const migrate = atomicChatLegacyDefault(config);
  if (selected === undefined && !migrate) return config;
  const context = selected ?? ATOMICCHAT_DEFAULT_CONTEXT;
  if (!Number.isSafeInteger(context) || context < 4096 || context > MAX_CONTEXT)
    throw new Error('Choose an AtomicChat context between 4K and 256K.');
  let user = setFlag(capture(config), contextFlag, null);
  let args = setFlag(config.args, contextFlag, context);
  // Old 4K profiles have no elastic KV flag. Stream the longer tail to RAM
  // instead of asking that the full context stay resident on a single GPU.
  const resident = Number(flagValue(user, residentFlag) ?? flagValue(args, residentFlag)) || 0;
  if (resident > context || (!resident && context >= 65536)) {
    args = setFlag(args, residentFlag, resident ? context : 16384);
    user = setFlag(user, residentFlag, null);
  }
  return stamped({...config, args, atomicchat_preview: true,
    ...(chosen ? {ui_context_chosen: true} : {})}, user);
}
