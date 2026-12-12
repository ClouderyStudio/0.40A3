// -----------------------------------------------------------------------------
// RemoteAssetService.cs — 服务器资源下发（"后面需要连接服务器的资源"）
// 按 pathId 对齐 inventory/美术资源清单.csv，仅覆盖清单中列出的对象；
// 清单为空或下载/校验失败时回退到包内原资源（fallback=bundled），保证玩法可用。
// -----------------------------------------------------------------------------
using System;
using System.Collections;
using System.Collections.Generic;
using System.Security.Cryptography;
using UnityEngine;

namespace Backend.Runtime
{
    public class RemoteAssetService : IRemoteAssetService
    {
        readonly BackendGateway _gw;
        readonly List<RemoteAssetEntry> _entries = new List<RemoteAssetEntry>();
        bool _manifestLoaded;

        public string ManifestVersion { get; private set; }
        public event Action<RemoteAssetEntry, byte[]> OnAssetReady;
        public IReadOnlyList<RemoteAssetEntry> Entries { get { return _entries; } }

        public RemoteAssetService(BackendGateway gw) { _gw = gw; }

        public void RefreshManifest(Action<List<RemoteAssetEntry>> cb)
        {
            _gw.StartCoroutine(CoManifest(cb));
        }

        IEnumerator CoManifest(Action<List<RemoteAssetEntry>> cb)
        {
            object resp = null;
            string url = _gw.Config.assetManifestPath + "?clientVersion=" + _gw.Config.clientVersion +
                         "&region=" + _gw.Config.region;
            yield return _gw.Get(url, false, r => resp = r);
            var d = SimpleJson.AsObject(SimpleJson.Data(resp));
            _manifestLoaded = true;
            _entries.Clear();
            if (d == null)
            {
                Debug.Log("[Backend] 资源清单获取失败，回退 bundled");
                cb?.Invoke(_entries);
                yield break;
            }
            ManifestVersion = SimpleJson.Str(d, "manifestVersion", "");
            var arr = SimpleJson.AsArray(d.ContainsKey("entries") ? d["entries"] : null);
            if (arr != null)
            {
                foreach (var o in arr)
                {
                    _entries.Add(new RemoteAssetEntry
                    {
                        Id = SimpleJson.Str(o, "id"),
                        PathId = SimpleJson.Int(o, "pathId"),
                        Type = SimpleJson.Str(o, "type"),
                        OriginalName = SimpleJson.Str(o, "originalName"),
                        Url = SimpleJson.Str(o, "url"),
                        Sha256 = SimpleJson.Str(o, "sha256"),
                        Size = SimpleJson.Long(o, "size"),
                        Width = SimpleJson.Int(o, "width"),
                        Height = SimpleJson.Int(o, "height"),
                        Format = SimpleJson.Str(o, "format"),
                        Scope = SimpleJson.Str(o, "scope"),
                        Optional = SimpleJson.Bool(o, "optional")
                    });
                }
            }
            Debug.Log("[Backend] 资源清单 " + ManifestVersion + " 条目 " + _entries.Count);
            cb?.Invoke(_entries);
        }

        public void ApplyAll(Action<int, int> onComplete)
        {
            _gw.StartCoroutine(CoApply(onComplete));
        }

        IEnumerator CoApply(Action<int, int> onComplete)
        {
            if (!_manifestLoaded)
            {
                RefreshManifest(_ => _gw.StartCoroutine(CoApply(onComplete)));
                yield break;
            }
            if (_entries.Count == 0)
            {
                // 清单为空 → 全部使用包内原资源，不做任何覆盖
                onComplete?.Invoke(0, 0);
                yield break;
            }
            int okCount = 0;
            foreach (var e in _entries)
            {
                var entry = e;
                byte[] data = null;
                yield return _gw.DownloadBytes(entry.Url, b => data = b);
                if (data == null)
                {
                    Debug.LogWarning("[Backend] 资源下载失败，使用包内原资源: " + entry.Id);
                    Report(entry.Id, false, entry.Sha256, 0);
                    continue;
                }
                if (!string.IsNullOrEmpty(entry.Sha256) && Sha256Hex(data) != entry.Sha256.ToLowerInvariant())
                {
                    Debug.LogWarning("[Backend] 资源校验失败，使用包内原资源: " + entry.Id);
                    Report(entry.Id, false, entry.Sha256, 0);
                    continue;
                }
                // 只在这里把数据交给业务层，按 pathId 覆盖；未列出的对象永不被触碰
                OnAssetReady?.Invoke(entry, data);
                Report(entry.Id, true, entry.Sha256, 0);
                okCount++;
            }
            onComplete?.Invoke(okCount, _entries.Count);
        }

        static string Sha256Hex(byte[] data)
        {
            using (var sha = SHA256.Create())
            {
                byte[] h = sha.ComputeHash(data);
                var sb = new System.Text.StringBuilder(h.Length * 2);
                foreach (byte b in h) sb.Append(b.ToString("x2"));
                return sb.ToString();
            }
        }

        public void Report(string assetId, bool success, string sha256, long elapsedMs)
        {
            var body = new Dictionary<string, object>
            {
                { "assetId", assetId }, { "success", success },
                { "sha256", sha256 }, { "elapsedMs", elapsedMs },
                { "manifestVersion", ManifestVersion }, { "clientVersion", _gw.Config.clientVersion }
            };
            _gw.StartCoroutine(_gw.Post("/v1/assets/report", body, false, null));
        }
    }
}
