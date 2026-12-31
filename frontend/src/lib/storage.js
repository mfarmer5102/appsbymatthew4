// Browsers that block site data throw on any access, which should not take the page down.
export const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The setting simply will not outlive the page.
  }
};
