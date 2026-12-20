/*
 * Sibyl – configuration
 *
 * To connect Sibyl to a real AI, set `endpoint` to the URL of your backend.
 *
 * The backend receives a POST request with this JSON body:
 *   { "messages": [ { "role": "user" | "assistant", "content": "..." } ] }
 *
 * and must respond with:
 *   { "reply": "the assistant's answer" }
 *
 * While `endpoint` is empty, Sibyl runs in demo mode and shows a placeholder reply.
 */
const CONFIG = {
  endpoint: ''
};
