// Contact form enhancements: in-page error messages, a character counter, and
// a record of failed submit attempts that's sent with the form. Without this
// file the form still works, using the browser's own HTML validation.

const form = document.querySelector(".contact-form");
const errorArea = document.getElementById("error-area");
const commentsInfo = document.getElementById("comments-info");
const formErrorsField = document.getElementById("form-errors-field");
const comments = document.getElementById("comments");

const fields = [form.elements.name, form.elements.email, comments];

// One entry per failed submit attempt: which field failed and why, never
// what the user typed.
const form_errors = [];

// A field's error only shows on blur once it has been edited, so tabbing
// through an empty form doesn't fill it with errors.
const editedFields = new Set();

// Each message starts with the field's name, so it makes sense on its own
// when a screen reader announces it.
const fieldLabels = {
  name: "Name",
  email: "Email",
  comments: "Comments",
};

// Checked in this order; the first one that's true is the recorded reason.
const validityFlags = [
  "valueMissing",
  "typeMismatch",
  "tooShort",
  "tooLong",
  "patternMismatch",
  "badInput",
];

function failingFlag(field) {
  for (const flag of validityFlags) {
    if (field.validity[flag]) {
      return flag;
    }
  }
  return "customError";
}

// Stores the message with setCustomValidity, so the browser's own submit
// popup uses it too. Returns "" when the field is valid.
function updateValidity(field) {
  // Clear the old message first: while one is set, the field always counts
  // as invalid and could never become valid again.
  field.setCustomValidity("");

  const label = fieldLabels[field.name];
  let message = "";

  if (field.validity.valueMissing) {
    if (field.name === "email") {
      message = `${label}: Enter your email address, like name@example.com.`;
    } else if (field.name === "comments") {
      message = `${label}: Enter a message of at least ${field.minLength} characters.`;
    } else {
      message = `${label}: Enter your name.`;
    }
  } else if (field.validity.typeMismatch) {
    message = `${label}: Enter an address like name@example.com.`;
  } else if (field.validity.tooShort) {
    // The live count is left to the counter.
    message = `${label}: Enter at least ${field.minLength} characters.`;
  } else if (!field.validity.valid) {
    // Unlikely, since maxlength stops typing past the limit.
    message = `${label}: Check this entry and try again.`;
  }

  field.setCustomValidity(message);
  return message;
}

function errorParagraph(field) {
  return document.getElementById(`${field.id}-error`);
}

function isErrorShowing(field) {
  return errorParagraph(field).textContent !== "";
}

// An empty message clears the paragraph, and CSS (p:empty) hides it.
function showError(field, message) {
  errorParagraph(field).textContent = message;
  if (message) {
    field.setAttribute("aria-invalid", "true");
  } else {
    field.removeAttribute("aria-invalid");
  }
}

// The counter switches to the warning style at this many characters left.
const WARNING_AT = 100;

function updateCharacterCount() {
  // The limit comes from the maxlength attribute, so it's only written in
  // the HTML.
  const limit = comments.maxLength;
  const remaining = limit - comments.value.length;

  const remainingText = remaining.toLocaleString("en-US");
  const limitText = limit.toLocaleString("en-US");

  if (remaining <= 0) {
    // Reaching the limit is allowed, so this is a notice, not an error.
    commentsInfo.textContent = `You've reached the ${limitText}-character limit.`;
  } else if (remaining <= WARNING_AT) {
    const unit = remaining === 1 ? "character" : "characters";
    commentsInfo.textContent = `Warning: only ${remainingText} ${unit} remaining.`;
  } else {
    commentsInfo.textContent = `${remainingText} characters remaining`;
  }

  commentsInfo.classList.toggle("is-warning", remaining <= WARNING_AT);
}

for (const field of fields) {
  field.addEventListener("input", () => {
    editedFields.add(field);
    const message = updateValidity(field);

    // Only update an error that's already showing; new errors wait for blur
    // so the user isn't interrupted while typing.
    if (isErrorShowing(field)) {
      showError(field, message);
    }
  });

  field.addEventListener("blur", () => {
    if (editedFields.has(field)) {
      showError(field, updateValidity(field));
    }
  });

  // "invalid" fires for each invalid field on a real submit attempt. This
  // script never calls checkValidity(), so every entry is a failed submit.
  field.addEventListener("invalid", () => {
    const message = updateValidity(field);

    form_errors.push({
      field: field.name,
      error: failingFlag(field),
      message: message,
      time: new Date().toISOString(),
    });

    showError(field, message);
  });
}

comments.addEventListener("input", updateCharacterCount);

// "submit" only fires once every field is valid. There's no preventDefault:
// the normal POST sends the error history to httpbin.org as "form-errors".
form.addEventListener("submit", () => {
  formErrorsField.value = JSON.stringify(form_errors);
});

// Set the custom messages now, so the browser's submit popup already uses
// them.
for (const field of fields) {
  updateValidity(field);
}

// These start hidden, so they never show when JavaScript is off.
errorArea.hidden = false;
commentsInfo.hidden = false;
updateCharacterCount();
