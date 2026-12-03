# Compact editors

Use this pattern for lists where someone edits several ingredients, quantities or prices in one sitting. The reference is **Make your own recipe**. **Your ingredient prices** uses the same controls with its pale sage header.

## Reuse in a modal or a view

The [shared stylesheet](components/ui/compact-editor.css) is loaded by the app layout. Put `editor-surface` on a native dialog or on a section in a page. In another project, import the same stylesheet and set `--editor-font` to the project's font stack if needed. The styles work with plain HTML. Ano Ulam uses its bundled Montserrat.

| Element | How to use it |
| --- | --- |
| Header | Use `editor-title` for the heading. The recipe uses a warm cream cover and the pantry uses sage. |
| Tools | Put search or the main editing action in `editor-toolbar`. Its bottom padding gives the first row room. |
| List | Use `editor-scroll` on the scrollable area and `editor-rows` on the list. Size the area with `--editor-list-height` for six regular rows. Include a sticky column heading's height in the scroll area when needed. Let short viewports show fewer rows. |
| Ingredient | Use `editor-item` for the local name and an optional small sticker. Longer names or secondary pack labels can wrap. |
| Quantity | Use `editor-number` for a compact, right-aligned input. Put a fixed unit beside it with `editor-unit`; use a label so tapping the unit focuses the field. Widen monetary fields locally with `--editor-field-width`. |
| Actions | Use `editor-action` for Save and add `editor-action-add` for an Add button. Keep `editor-footer` outside the scrolling list so Save stays reachable. |

The standard row is 40 CSS pixels with a 66-pixel quantity box. On touch screens the row grows to 50 pixels and the field retains a 44-pixel tap area. Let the shared classes handle these differences. Use the view's own column layout for its content.

```html
<label class="editor-number">
  <input type="text" inputmode="decimal" aria-label="Kamatis quantity in grams" value="250">
  <span class="editor-unit" aria-hidden="true">g</span>
</label>
```
