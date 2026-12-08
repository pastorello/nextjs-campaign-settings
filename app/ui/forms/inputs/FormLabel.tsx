import { Label } from "@headlessui/react";

interface FormLabelProps {
  label: string;
}

const FormLabel = ({ label }: FormLabelProps) => (
  <Label className="mb-[10px] text-sm font-medium text-ink">{label}</Label>
);

export default FormLabel;
