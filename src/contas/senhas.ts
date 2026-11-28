import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derivar(senha: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    scrypt(senha, sal, 64, (erro, chave) => {
      if (erro) rejeitar(erro);
      else resolver(chave);
    });
  });
}

export async function hashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return sal.toString('hex') + ':' + (await derivar(senha, sal)).toString('hex');
}

export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  const [sal, esperado] = hash.split(':');
  if (!sal || !esperado || !/^[a-f0-9]{128}$/.test(esperado)) return false;
  const calculado = await derivar(senha, Buffer.from(sal, 'hex'));
  return timingSafeEqual(calculado, Buffer.from(esperado, 'hex'));
}
