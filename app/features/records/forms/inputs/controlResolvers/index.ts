import ControlType from "@/app/lib/definitions/types/ControlType";
import type { ControlResolver } from "./ControlResolver";
import resolveChoiceProps from "./resolveChoiceProps";
import resolveTextProps from "./resolveTextProps";
import resolveTextareaProps, {
  resolveRichTextProps,
} from "./resolveLongTextProps";

const noExtraProps: ControlResolver = () => ({});

/** Each control type's own props, on top of the label, value and onChange every control gets. */
const controlResolvers: Record<ControlType, ControlResolver> = {
  [ControlType.Text]: resolveTextProps,
  [ControlType.Textarea]: resolveTextareaProps,
  [ControlType.RichText]: resolveRichTextProps,
  [ControlType.Bool]: noExtraProps,
  [ControlType.Select]: resolveChoiceProps,
  [ControlType.Multiselect]: resolveChoiceProps,
  [ControlType.Image]: noExtraProps,
};

export default controlResolvers;
