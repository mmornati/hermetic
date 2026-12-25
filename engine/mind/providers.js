// Fournisseurs proposés dans le réglage. Tout autre serveur compatible s'ajoute par son adresse, avec le choix « autre ».
// limit : nom du paramètre qui borne la réponse. check : adresse qui teste la clé quand la liste des modèles est publique.
const NEW = 'max_completion_tokens', OLD = 'max_tokens';
export const PROVIDERS = {
  anthropic: { name: 'Anthropic', dialect: 'anthropic', url: 'https://api.anthropic.com/v1', model: 'claude-haiku-5-5', keys: 'https://platform.claude.com/settings/keys' },
  openai: { name: 'OpenAI', dialect: 'openai', url: 'https://api.openai.com/v1', limit: NEW, keys: 'https://platform.openai.com/api-keys' },
  openrouter: { name: 'OpenRouter', dialect: 'openai', url: 'https://openrouter.ai/api/v1', limit: OLD, check: '/key', keys: 'https://openrouter.ai/settings/keys' },
  mistral: { name: 'Mistral', dialect: 'openai', url: 'https://api.mistral.ai/v1', limit: OLD },
  gemini: { name: 'Google Gemini', dialect: 'openai', url: 'https://generativelanguage.googleapis.com/v1beta/openai', limit: OLD },
  groq: { name: 'Groq', dialect: 'openai', url: 'https://api.groq.com/openai/v1', limit: NEW },
  xai: { name: 'xAI', dialect: 'openai', url: 'https://api.x.ai/v1', limit: NEW },
  deepseek: { name: 'DeepSeek', dialect: 'openai', url: 'https://api.deepseek.com', limit: OLD },
  ollama: { name: 'Ollama', dialect: 'openai', url: 'http://localhost:11434/v1', limit: OLD, local: true },
  lmstudio: { name: 'LM Studio', dialect: 'openai', url: 'http://localhost:1234/v1', limit: OLD, local: true }
};
