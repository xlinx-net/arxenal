# A form, as a proposal

Nothing of this is built. It is what a `form` would be if the kit had one. It follows from "What forms need" in `docs/catalogue-round-2.md` and from xlinx's design for app files (`2026-12-28-xlinx-app-files-design.md`).
What fields need for it is there already: `required`, `changed`, `now`, `why_not`, and a reason on what is disabled.

## What it is

A page whose controls change a draft. Nobody has the draft until somebody sends it. It has a page's options, holds any components, and these besides:

| Option | Type | |
| --- | --- | --- |
| `children` | any | Fields and other controls. Those with a value belong to the draft, by their ids |
| `values` | record | What is so now. When it changes, a field that nobody touched follows, and one that was changed gets `now` |
| `send` | string, "Save" | The word for sending |
| `cancel` | string, "Cancel" | The word for taking everything back |
| `confirm_after_send` | record | `label` and `within`: after sending, one question. Without an answer in that time the old values come back. For settings that can cut off whoever changes them |
| `on_send` | callback(changes) | Gets all changes at once, and answers yes or no, with a reason for a field or for the whole |
| `on_cancel` | callback | |

It has `changes()`, `is_valid()`, `send()` and `cancel()`. It does the bookkeeping that fields don't: sets `changed` where a value differs from what it began with, sets `now`, and raises the draft's number with each change.

## To others

- Its controls, as on any page. Changing one isn't a `writes`; sending is.
- `<id>-send` and `<id>-cancel`, last, and only while something is changed. If a field isn't valid, sending is there and disabled, and `why_disabled` names the first one: "Address: Required".
- **Sending names the draft that was seen.** A change from elsewhere raises the number, and a press that was made for the one before is refused. In xlinx that is `aim`; here it would be a second key beside that of the
  page, or the page's key itself. The second is less to build, and also refuses a harmless change of another field that was on its way.
- The list of changes as text that has to be read first: "Address 192.168.1.5 → 192.168.1.6".

## With the dial

As a page: turning goes through the fields and then to Save and Cancel, which come and go at the end, so nothing before them moves. `back` lets go of what is held and then leaves. **Leaving neither sends nor cancels:** the draft stays with the app, and the row that leads
to the form can say "not saved" (`detail`). After sending with `confirm_after_send`, a dialog that can't be left asks the one question. Its press proves that the way still works.

## To decide

1. **Does the kit get it, or only what fields say?** xlinx's app files need the rules anyway, as a state machine with cases that has no screen. The kit's could be that same one with a page around it. Proposed: build it once, there, and
   let the kit draw it.
2. **Who keeps the draft?** Proposed: the app, so that two screens see one. The component is given it and only reports changes.
3. **May one wait for `within`?** It is time as the subject: giving up on an answer. The kit's rule against time allows that. Proposed: yes, with a clock that tests can hand in.
4. **A key of its own for the draft?** Proposed: yes, as `aim` in xlinx, so that two people can change two fields.
5. **What isn't a field:** a toggle, a slider or a select in a form has `changed` and `now` as well? Today only fields have them. Proposed: all controls with a value.

## Decided, 2026-12-28

Agreed between the kit and xlinx's app files.

1. **The kit gets no form of its own.** The form is the state machine of xlinx's app files (`packages/xlinx-app-file/src/draft.ts`
   in the xlinx repository), and the kit draws what it says. A second machine here would be a second opinion.
2. **Its cases stay there** (`packages/xlinx-app-file/cases/forms.json`). They test a state machine and not a component.
   A C++ machine for boards is held to the same file.
3. **The app keeps the draft**, and also the place where the old values are noted before sending, so that they come back
   after a restart in the middle of the question. A component can't do that by itself.
4. **Waiting for an answer** uses a clock that is handed in. **Sending names the draft that was seen**, as `aim`.
5. **`changed` and `now` are for every control with a value**, toggles and choices too, not only fields. To do in the
   catalogue's next round. Done in the third.
