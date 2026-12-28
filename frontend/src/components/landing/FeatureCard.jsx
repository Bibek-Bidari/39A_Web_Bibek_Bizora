import Card from "../ui/Card";

export default function FeatureCard({ title, description }) {
  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {description}
      </p>
    </Card>
  );
}
