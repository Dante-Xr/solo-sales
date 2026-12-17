import { compare } from "bcryptjs"
import { verifyPassword } from "better-auth/crypto"

// 迁移来的 bcrypt 凭据继续使用原密码，新密码沿用 Better Auth 的 scrypt。
export async function verifyCredentialPassword(input: { hash: string; password: string }) {
  if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(input.hash)) {
    return compare(input.password, input.hash)
  }
  if (!/^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(input.hash)) return false
  return verifyPassword(input)
}
