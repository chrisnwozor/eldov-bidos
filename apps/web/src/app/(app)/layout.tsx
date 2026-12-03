import { AppSidebar } from "@/components/app-sidebar";
import { requireUser } from "@/lib/auth/dal";
import { getSettings } from "@/lib/settings";
import { logoutAction } from "../auth-actions";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser({ allowPasswordChange: true });
  const settings = await getSettings();
  return (
    <div className="min-h-screen">
      <div className="print:hidden"><AppSidebar orgName={settings.orgName} userName={user.name} role={user.role} logoutAction={logoutAction} /></div>
      <div className="min-w-0 lg:pl-60 print:pl-0">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}
