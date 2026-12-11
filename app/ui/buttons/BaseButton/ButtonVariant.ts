enum ButtonVariant {
  primary = "primary",
  secondary = "secondary",
  danger = "danger",
  neutral = "neutral",

  /**
   * No border or fill, rubric text (SPEC-037 §5.5): the quiet companion of a
   * primary action, such as a form's "Annulla" beside "Salva".
   */
  ghost = "ghost",

  /**
   * Secondary at rest, danger-coloured only on hover/active (TD-118). For a
   * row action that needs the destructive colour to read as a warning on
   * interaction rather than compete with the rest of the row at rest — the
   * admin list's icon-only delete button is the only caller today.
   */
  ghostDanger = "ghostDanger",
}

export default ButtonVariant;
