const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
const supabase = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  : null;
 
export default async function handler(req, res) {
  if (!supabase) {
    return res.status(500).json({ error: "SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set" });
  }
 
  try {
    // READ: return every row, oldest first
    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("todos")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return res.status(200).json(data);
    }
 
    // CREATE: insert one row and send it back
    if (req.method === "POST") {
      const text = String(req.body?.text ?? "").trim();
      if (!text) return res.status(400).json({ error: "Missing text" });
      if (text.length > 200) return res.status(400).json({ error: "Text is longer than 200 characters" });
 
      const { data, error } = await supabase
        .from("todos")
        .insert({ text })
        .select()      // without .select() Supabase returns no data
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }
 
    // UPDATE: mark a todo as done or not done
    if (req.method === "PATCH") {
      const { id, done } = req.body ?? {};
      if (!id || typeof done !== "boolean") {
        return res.status(400).json({ error: "Send id and done (true or false)" });
      }
      const { data, error } = await supabase
        .from("todos")
        .update({ done })
        .eq("id", id)
        .select();
      if (error) throw error;
      if (data.length === 0) return res.status(404).json({ error: "Not found (or blocked by RLS)" });
      return res.status(200).json(data[0]);
    }
 
    // DELETE: remove one row, chosen by ?id=...
    if (req.method === "DELETE") {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: "Missing id" });
      const { data, error } = await supabase
        .from("todos")
        .delete()
        .eq("id", id)
        .select();
      if (error) throw error;
      if (data.length === 0) return res.status(404).json({ error: "Not found (or blocked by RLS)" });
      return res.status(200).json({ deleted: id });
    }
 
    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);  // visible in the terminal locally, and in Vercel → Logs
    return res.status(500).json({ error: err.message });
  }
}