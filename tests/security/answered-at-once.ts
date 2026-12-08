// proxy.ts answers every request at once but two, whose answers it awaits: the health address's verdict
// (lib/security/health.ts) and a submission of the password page's form, whose body it reads (lib/security/login-form.ts).
// The tests of its other answers read them as they come, and fail if one comes as a promise.
export function answeredAtOnce(answer: Response | Promise<Response>): Response {
  if (answer instanceof Promise) throw new Error("proxy.ts answered this address with a promise: only the health address and a password page's submission await");
  return answer;
}
