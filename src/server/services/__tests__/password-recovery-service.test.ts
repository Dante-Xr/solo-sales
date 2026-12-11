jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    verification: { findUnique: jest.fn(), delete: jest.fn(), create: jest.fn(), update: jest.fn() },
    accountRecoveryAudit: { create: jest.fn() },
  },
}))

jest.mock("@/lib/auth", () => ({ auth: { api: { resetPassword: jest.fn() } } }))
jest.mock("@/lib/auth/password-policy", () => ({ validatePassword: jest.fn(() => ({ valid: true })) }))
jest.mock("@/lib/auth/recovery-crypto", () => ({
  hashRecoverySecret: jest.fn((value: string) => `hash:${value}`),
  verifyRecoverySecret: jest.fn(() => true),
}))
jest.mock("../account-recovery-audit-service", () => ({ recordAccountRecoveryAudit: jest.fn() }))
jest.mock("../auth-email-job-service", () => ({ enqueueAuthEmail: jest.fn() }))

import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { confirmUserPasswordReset } from "../password-recovery-service"

describe("confirmUserPasswordReset", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.AUTH_RECOVERY_HMAC_SECRET = "test-recovery-secret"
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: "user-1", banned: false, banExpires: null, adminProfile: null })
    ;(prisma.verification.findUnique as jest.Mock).mockResolvedValue({
      id: "otp-record",
      value: "otp-hash:0",
      expiresAt: new Date(Date.now() + 60_000),
    })
    ;(auth.api.resetPassword as unknown as jest.Mock).mockResolvedValue({ status: true })
    ;(prisma.verification.delete as jest.Mock).mockResolvedValue({})
    ;(prisma.verification.create as jest.Mock).mockResolvedValue({})
    ;(prisma.accountRecoveryAudit.create as jest.Mock).mockResolvedValue({})
  })

  it("stores the reset token under the identifier Better Auth consumes", async () => {
    await expect(confirmUserPasswordReset({
      email: "user@example.com",
      otp: "123456",
      password: "Secure!Password1",
    })).resolves.toBe(true)

    const resetToken = (prisma.verification.create as jest.Mock).mock.calls[0][0].data
    expect(resetToken.identifier).toBe(resetToken.id)
  })
})
