import { ReactNode } from "react";

export default function PageTemplate({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <section className="px-3 py-5 pb-24 md:px-5 md:py-8 md:pb-10 xl:px-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg">{title}</h1>
          <p className="text-xs font-light">{desc}</p>
        </div>
      </div>
      <div>{children}</div>
    </section>
  );
}
