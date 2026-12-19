export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-sm px-4 pt-20">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
        Admin login
      </h1>

      {error && (
        <p className="mt-4 rounded bg-[#111111] px-4 py-3 text-[#F7F3E8]">{error}</p>
      )}

      <form action="/api/admin/login" method="post" className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          Admin password
          <input
            name="password"
            type="password"
            required
            autoFocus
            className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-3"
          />
        </label>
        <button
          type="submit"
          className="w-full rounded bg-[#1B4D2E] px-5 py-3 font-semibold text-white hover:bg-[#14391F]"
        >
          Log in
        </button>
      </form>
    </div>
  );
}