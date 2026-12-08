export default function JsonLd({ data }: { data: unknown }) {
  // Escape < so no string inside the data can close the script element.
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
