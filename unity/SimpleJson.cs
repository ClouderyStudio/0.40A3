// -----------------------------------------------------------------------------
// SimpleJson.cs — 轻量 JSON 解析（Unity 2019.4 / IL2CPP 兼容，C# 7.3）
// 供后端适配层解析 REST/WebSocket 消息；避免引入额外依赖。
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Backend.Runtime
{
    public static class SimpleJson
    {
        public static object Parse(string s)
        {
            if (s == null) return null;
            int i = 0;
            object v = ParseValue(s, ref i);
            return v;
        }

        public static Dictionary<string, object> AsObject(object o)
        {
            return o as Dictionary<string, object>;
        }

        public static List<object> AsArray(object o)
        {
            return o as List<object>;
        }

        public static string Str(object o, string key, string def = "")
        {
            var d = AsObject(o);
            if (d != null && d.TryGetValue(key, out var v) && v != null) return Convert.ToString(v, CultureInfo.InvariantCulture);
            return def;
        }

        public static int Int(object o, string key, int def = 0)
        {
            var d = AsObject(o);
            if (d != null && d.TryGetValue(key, out var v) && v != null)
            {
                if (v is double) return (int)(double)v;
                if (v is long) return (int)(long)v;
                int r;
                if (int.TryParse(Convert.ToString(v, CultureInfo.InvariantCulture), out r)) return r;
            }
            return def;
        }

        public static long Long(object o, string key, long def = 0)
        {
            var d = AsObject(o);
            if (d != null && d.TryGetValue(key, out var v) && v != null)
            {
                if (v is double) return (long)(double)v;
                if (v is long) return (long)v;
                long r;
                if (long.TryParse(Convert.ToString(v, CultureInfo.InvariantCulture), out r)) return r;
            }
            return def;
        }

        public static bool Bool(object o, string key, bool def = false)
        {
            var d = AsObject(o);
            if (d != null && d.TryGetValue(key, out var v) && v is bool) return (bool)v;
            return def;
        }

        public static object Data(object root)
        {
            var d = AsObject(root);
            object v;
            if (d != null && d.TryGetValue("data", out v)) return v;
            return null;
        }

        public static string ErrorCode(object root)
        {
            var d = AsObject(root);
            object v;
            if (d != null && d.TryGetValue("error", out v)) return Str(v, "code", "");
            return "";
        }

        public static string Serialize(Dictionary<string, object> d)
        {
            var sb = new StringBuilder();
            WriteValue(sb, d);
            return sb.ToString();
        }

        static void Skip(string s, ref int i)
        {
            while (i < s.Length && char.IsWhiteSpace(s[i])) i++;
        }

        static object ParseValue(string s, ref int i)
        {
            Skip(s, ref i);
            if (i >= s.Length) return null;
            char c = s[i];
            if (c == '{') return ParseObject(s, ref i);
            if (c == '[') return ParseArray(s, ref i);
            if (c == '"') return ParseString(s, ref i);
            if (c == 't' && s.Substring(i).StartsWith("true")) { i += 4; return true; }
            if (c == 'f' && s.Substring(i).StartsWith("false")) { i += 5; return false; }
            if (c == 'n' && s.Substring(i).StartsWith("null")) { i += 4; return null; }
            return ParseNumber(s, ref i);
        }

        static Dictionary<string, object> ParseObject(string s, ref int i)
        {
            var d = new Dictionary<string, object>();
            i++; // {
            while (i < s.Length)
            {
                Skip(s, ref i);
                if (i < s.Length && s[i] == '}') { i++; return d; }
                string k = ParseString(s, ref i);
                Skip(s, ref i);
                if (i < s.Length && s[i] == ':') i++;
                d[k] = ParseValue(s, ref i);
                Skip(s, ref i);
                if (i < s.Length && s[i] == ',') { i++; continue; }
                if (i < s.Length && s[i] == '}') { i++; return d; }
                break;
            }
            return d;
        }

        static List<object> ParseArray(string s, ref int i)
        {
            var a = new List<object>();
            i++; // [
            while (i < s.Length)
            {
                Skip(s, ref i);
                if (i < s.Length && s[i] == ']') { i++; return a; }
                a.Add(ParseValue(s, ref i));
                Skip(s, ref i);
                if (i < s.Length && s[i] == ',') { i++; continue; }
                if (i < s.Length && s[i] == ']') { i++; return a; }
                break;
            }
            return a;
        }

        static string ParseString(string s, ref int i)
        {
            if (i >= s.Length || s[i] != '"') return "";
            i++;
            var sb = new StringBuilder();
            while (i < s.Length)
            {
                char c = s[i++];
                if (c == '"') return sb.ToString();
                if (c == '\\')
                {
                    if (i >= s.Length) break;
                    char e = s[i++];
                    switch (e)
                    {
                        case '"': sb.Append('"'); break;
                        case '\\': sb.Append('\\'); break;
                        case '/': sb.Append('/'); break;
                        case 'b': sb.Append('\b'); break;
                        case 'f': sb.Append('\f'); break;
                        case 'n': sb.Append('\n'); break;
                        case 'r': sb.Append('\r'); break;
                        case 't': sb.Append('\t'); break;
                        case 'u':
                            if (i + 4 <= s.Length)
                            {
                                int code;
                                if (int.TryParse(s.Substring(i, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out code))
                                    sb.Append((char)code);
                                i += 4;
                            }
                            break;
                        default: sb.Append(e); break;
                    }
                }
                else sb.Append(c);
            }
            return sb.ToString();
        }

        static object ParseNumber(string s, ref int i)
        {
            int start = i;
            while (i < s.Length && (char.IsDigit(s[i]) || s[i] == '-' || s[i] == '+' || s[i] == '.' || s[i] == 'e' || s[i] == 'E')) i++;
            string n = s.Substring(start, i - start);
            double d;
            if (double.TryParse(n, NumberStyles.Float, CultureInfo.InvariantCulture, out d)) return d;
            return 0.0;
        }

        static void WriteValue(StringBuilder sb, object v)
        {
            if (v == null) { sb.Append("null"); return; }
            if (v is string) { WriteString(sb, (string)v); return; }
            if (v is bool) { sb.Append((bool)v ? "true" : "false"); return; }
            if (v is double || v is float || v is int || v is long)
            {
                sb.Append(Convert.ToString(v, CultureInfo.InvariantCulture));
                return;
            }
            var a = v as List<object>;
            if (a != null)
            {
                sb.Append('[');
                for (int i = 0; i < a.Count; i++)
                {
                    if (i > 0) sb.Append(',');
                    WriteValue(sb, a[i]);
                }
                sb.Append(']');
                return;
            }
            var d = v as Dictionary<string, object>;
            if (d != null)
            {
                sb.Append('{');
                bool first = true;
                foreach (var kv in d)
                {
                    if (!first) sb.Append(',');
                    first = false;
                    WriteString(sb, kv.Key);
                    sb.Append(':');
                    WriteValue(sb, kv.Value);
                }
                sb.Append('}');
                return;
            }
            WriteString(sb, Convert.ToString(v, CultureInfo.InvariantCulture));
        }

        static void WriteString(StringBuilder sb, string s)
        {
            sb.Append('"');
            foreach (char c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < 0x20) sb.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                        else sb.Append(c);
                        break;
                }
            }
            sb.Append('"');
        }
    }
}
