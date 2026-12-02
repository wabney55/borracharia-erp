import { prisma } from "@/lib/prisma";
import { requireUser, userCanManage, userCanSeeAllBranches } from "@/lib/session";
import { CompanyProfile } from "@/components/company-profile";

export default async function CompanyPage() {
  const user = await requireUser();
  const [company, certificate] = await Promise.all([
    user.company ?? prisma.company.findUniqueOrThrow({ where: { id: user.companyId } }),
    prisma.fiscalCertificate.findUnique({ where: { companyId: user.companyId }, select: { certificateName: true, updatedAt: true } }),
  ]);
  return <CompanyProfile
    initialCompany={company}
    initialFiscalCertificate={certificate ? { name: certificate.certificateName, updatedAt: certificate.updatedAt.toISOString() } : null}
    canManage={userCanManage(user) && userCanSeeAllBranches(user)}
  />;
}
