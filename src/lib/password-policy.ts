export const PASSWORD_POLICY_MESSAGE = "A senha deve ter pelo menos 8 caracteres, incluir ao menos uma letra e não conter números em sequência, como 123 ou 321.";

const sequentialDigits = /(?:012|123|234|345|456|567|678|789|987|876|765|654|543|432|321|210)/;

export function isPasswordValid(password: string) {
  return password.length >= 8
    && password.length <= 100
    && /\p{L}/u.test(password)
    && !sequentialDigits.test(password);
}
