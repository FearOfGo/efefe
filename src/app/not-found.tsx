import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = { title: "No encontrado - EfeEfe" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="page-in mx-auto max-w-[1200px] px-4 py-20 sm:py-28">
        <h1 className="display text-[clamp(2.25rem,7vw,4.5rem)]">
          Esta foto salió velada.
        </h1>
        <p className="mt-5 max-w-[46ch] text-lg text-muted">
          La página no existe, o la persona cambió de nombre o borró la foto.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/explorar" className="btn btn-ink">
            Explorar perfiles
          </Link>
          <Link href="/buscar" className="btn btn-line">
            Buscar usuario
          </Link>
        </div>
      </main>
    </>
  );
}
