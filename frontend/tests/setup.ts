import "@testing-library/jest-dom/vitest";

if (!HTMLDialogElement.prototype.showModal) {
  // jsdom belum menyediakan perilaku dialog modal.
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) { this.open = true; },
    close(this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    },
  });
}
