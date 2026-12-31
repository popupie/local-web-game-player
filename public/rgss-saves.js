// rgsstools save bridge. Load after urge-helper.js and before Game.js.
// Players can also supply this script for exports made before version 2.
(() => {
  const runtime = window.Module;
  if (!Array.isArray(runtime?.preRun) || runtime.rgsstoolsSaves) return;

  // The players already scope database names by library entry. Standalone
  // exports need their own identity when served from the same localhost URL.
  const database = window.rgsstoolsSaveDatabase || "rgsstools-saves:standalone";
  let failure;
  let pending = Promise.resolve();

  function warn(error) {
    console.error("[rgsstools] Save storage failed", error);
    if (failure) return;
    failure = error || new Error("Save storage failed.");
    const warning = document.createElement("div");
    warning.setAttribute("role", "alert");
    warning.style.cssText =
      "position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#701a16;color:white;padding:10px;text-align:center";
    warning.textContent =
      "Game saves may be lost when you close this page. Check browser storage and available space.";
    document.documentElement.append(warning);
  }

  function savePath(path) {
    if (
      typeof path !== "string" ||
      !/\.(?:rxdata|rvdata2?|sav|png)$/iu.test(path)
    )
      return false;
    const parts = path.split("/");
    if (
      parts.some(
        (part) => !part || part.startsWith(".") || /[\\:\x00-\x1f]/u.test(part),
      )
    )
      return false;
    return parts.length === 1
      ? /^(?:sav|autosave|quicksave|global|config)/iu.test(path)
      : /^(?:UserData|Saves?)$/iu.test(parts[0]);
  }

  function restore(fs) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(database);
      request.onupgradeneeded = () => request.result.createObjectStore("files");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        try {
          const tx = db.transaction("files");
          tx.onabort = () => {
            db.close();
            reject(tx.error ?? new Error("Invalid RGSS save database."));
          };
          tx.oncomplete = () => resolve(db);
          const cursor = tx.objectStore("files").openCursor();
          cursor.onsuccess = () => {
            const row = cursor.result;
            if (!row) return;
            const { key, value } = row;
            if (!savePath(key) || !(value instanceof Uint8Array)) {
              tx.abort();
              return;
            }
            const slash = key.lastIndexOf("/");
            if (slash >= 0) fs.mkdirTree("/" + key.slice(0, slash));
            fs.writeFile("/" + key, value);
            row.continue();
          };
        } catch (error) {
          db.close();
          reject(error);
        }
      };
    });
  }

  function watch(fs, db) {
    // Start the transaction synchronously on close. IndexedDB clones bytes
    // before returning, so a subsequent write cannot change this snapshot.
    function commit(path, removed) {
      const put = savePath(path);
      const drop = savePath(removed);
      if (!put && !drop) return;
      pending = new Promise((resolve, reject) => {
        const bytes = put && fs.readFile("/" + path);
        const tx = db.transaction("files", "readwrite");
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        const files = tx.objectStore("files");
        if (put) files.put(bytes, path);
        if (drop && removed !== path) files.delete(removed);
      }).catch(warn);
    }

    const { close, rename, unlink, createDataFile } = fs;
    // URGE also writes downloaded assets through FS.close.
    let loadingAsset = false;
    fs.createDataFile = function (...args) {
      loadingAsset = true;
      try {
        return createDataFile.apply(this, args);
      } finally {
        loadingAsset = false;
      }
    };
    fs.close = function (stream) {
      const node = stream.node;
      const writable =
        !loadingAsset && stream.flags & 3 && node && fs.isFile(node.mode);
      const result = close.call(this, stream);
      if (writable) {
        const path = fs.getPath(node);
        if (savePath(path.slice(1)) && fs.analyzePath(path).object === node)
          commit(path.slice(1));
      }
      return result;
    };
    const relative = (path) => fs.analyzePath(path).path?.slice(1);
    fs.rename = function (from, to) {
      const oldPath = relative(from);
      const result = rename.call(this, from, to);
      commit(relative(to), oldPath);
      return result;
    };
    fs.unlink = function (path) {
      const oldPath = relative(path);
      const result = unlink.call(this, path);
      commit(null, oldPath);
      return result;
    };
  }

  runtime.rgsstoolsSaves = {
    async flush() {
      // Transactions on this store complete in creation order.
      await pending;
      if (failure) throw failure;
    },
  };
  runtime.preRun.push(() => {
    runtime.addRunDependency("rgsstools-saves");
    pending = restore(FS)
      .then((db) => watch(FS, db))
      .catch(warn)
      .finally(() => runtime.removeRunDependency("rgsstools-saves"));
  });
})();
