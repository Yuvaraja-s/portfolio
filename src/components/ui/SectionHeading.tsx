type Props = {
  issue: string;
  title: string;
  description?: string;
};

export default function SectionHeading({ issue, title, description }: Props) {
  return (
    <div className="mb-14 text-center">
      <span className="eyebrow-tag justify-center">
        <span className="h-1.5 w-1.5 rounded-full bg-web-red" />
        Issue #{issue}
      </span>
      <h2 className="mt-3 font-display text-4xl tracking-wide text-paper sm:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mx-auto mt-4 max-w-xl text-balance font-sans text-sm text-paper/60 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
