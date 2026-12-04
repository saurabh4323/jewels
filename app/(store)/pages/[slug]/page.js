import Link from "next/link";
import { notFound } from "next/navigation";
import ContactForm from "@/components/ContactForm";
import { getPage } from "@/lib/catalog";

export async function generateMetadata({ params }) {
  const page = await getPage((await params).slug);
  return { title: page ? page.title : "Not found" };
}

export default async function InfoPage({ params }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <div className="container">
      <div className="breadcrumb"><Link href="/">Home</Link> / {page.title}</div>
      <article className="prose">
        <h1>{page.title}</h1>
        {page.body.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
        {slug === "contact-us" && <ContactForm />}
      </article>
    </div>
  );
}
