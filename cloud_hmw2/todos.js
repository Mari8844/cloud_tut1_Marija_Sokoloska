const priority = req.body?.priority ?? "normal";
if (!["low", "normal", "high"].includes(priority))
  return res.status(400).json({ error: "bad priority" });
… .insert({ text, priority }) …
