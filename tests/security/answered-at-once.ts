// proxy.ts answers every address at once but the health address, whose verdict it awaits (lib/security/health.ts): the
// tests of its other answers read them as they come, and fail if one comes as a promise.
export function answeredAtOnce(answer: Response | Promise<Response>): Response {
  if (answer instanceof Promise) throw new Error("proxy.ts answered this address with a promise: only the health address awaits");
  return answer;
}
