import Select from "@/app/features/records/forms/inputs/Select";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import CheckboxInput from "@/app/features/records/forms/inputs/CheckboxInput";
import TextareaInput from "@/app/features/records/forms/inputs/TextareaInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import ImageInput from "@/app/features/records/forms/inputs/ImageInput";
import ControlProps from "@/app/lib/definitions/interfaces/forms/ControlProps";
import ControlType from "@/app/lib/definitions/types/ControlType";

/**
 * Which component renders which control type. Typed on the shared ControlProps
 * now instead of `ComponentType<any>` — the four controls disagreed about
 * `value` until they were aligned on MetaValue (TD-08 step 4).
 */
const controlComponents: Record<
  ControlType,
  React.ComponentType<ControlProps>
> = {
  text: TextInput,
  textarea: TextareaInput,
  richText: RichTextInput,
  bool: CheckboxInput,
  select: Select,
  multiselect: Select,
  image: ImageInput,
};

export default controlComponents;
