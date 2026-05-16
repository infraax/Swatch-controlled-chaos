import StaffClient from "./staff-client";

export const dynamic = "force-dynamic";

export default async function StaffPage({
  params,
}: {
  params: Promise<{ store: string }>;
}) {
  const { store } = await params;
  return <StaffClient storeId={store} />;
}
