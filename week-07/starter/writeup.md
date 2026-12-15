# Week 7: Bookstore defensive review

| Finding | Change | Verification |
| --- | --- | --- |
| Search interpolated raw input into SQL | Bind the search pattern as a query parameter | Test ordinary matching and empty results |
| Source defined unused demo credentials | Remove both constants; ignore local environment and database files | Inspect the updated source |
| Browser could insert review text as markup | Create paragraph nodes and set `textContent` | Inspect the rendering code; existing review API test still passes |
| Same-origin app enabled unnecessary cross-origin sharing | Remove CORS middleware | Inspect application setup |
| Older HTTP client pin | Update the supported requests range | Install updated requirements and exercise HTTP adapter behavior in tests |

## Summary endpoint

The model receives the application instruction separately from the review
text and has no tools or privileged actions. The API bounds the input and
output, checks the provider HTTP status, and returns a generic error for
invalid results or provider failures. These measures limit exposure; they
do not guarantee the model will always follow its instruction.

## Verification

`python -m pytest -q`: **8 passed**. Summary tests stub the provider and cover
an ordinary review and a provider timeout; they are not live model validation.
No offensive demonstration was performed.
A targeted local Semgrep scan reported four Python findings before the changes
and zero afterward (two credential declarations, open CORS and interpolated
SQL). The HTML rendering fix was verified separately by source inspection; the
targeted scan is not a comprehensive vulnerability or dependency assessment.

## What the review shows

Static inspection can point to places where untrusted input crosses into
a sensitive operation. Binding data separately from commands makes the
boundary explicit. Tests check that ordinary behavior still works after
remediation; passing those tests is not a security guarantee.
