// ===== 反推签名桩 / IL2CPP v24 global-metadata.dat =====
// 命名空间: AnyThinkAds
// 由明文元数据反推：仅类型名、方法名、参数名与 metadata token，
// 不含原实现、返回类型与参数类型（TypeIndex 需 GameAssembly.dll registration 解析）。
// 用途：工程骨架编译、符号定位、按玩法逐项补写实现。禁止当作原源码使用。

namespace AnyThinkAds {

// typedef token 0x0200011d  typeIndex=5060
public class ATAdsClientFactory {
    // token 0x0600077e  slot=65535  params: -
    public void BuildBannerAdClient() { throw new System.NotImplementedException(); }
    // token 0x0600077f  slot=65535  params: -
    public void BuildInterstitialAdClient() { throw new System.NotImplementedException(); }
    // token 0x06000780  slot=65535  params: -
    public void BuildNativeAdClient() { throw new System.NotImplementedException(); }
    // token 0x06000781  slot=65535  params: -
    public void BuildNativeBannerAdClient() { throw new System.NotImplementedException(); }
    // token 0x06000782  slot=65535  params: -
    public void BuildRewardedVideoAdClient() { throw new System.NotImplementedException(); }
    // token 0x06000783  slot=65535  params: -
    public void BuildSDKAPIClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x0200011e  typeIndex=5061
public class UnitySDKAPIClient {
    // token 0x06000785  slot=4  params: appId, appkey
    public void initSDK(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000786  slot=5  params: appId, appkey, listener
    public void initSDK(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000787  slot=6  params: listener
    public void getUserLocation(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000788  slot=7  params: level
    public void setGDPRLevel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000789  slot=8  params: -
    public void showGDPRAuth() { throw new System.NotImplementedException(); }
    // token 0x0600078a  slot=9  params: networkType, mapJson
    public void addNetworkGDPRInfo(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600078b  slot=10  params: -
    public void setPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x0600078c  slot=11  params: -
    public void purchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x0600078d  slot=12  params: -
    public void clearPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x0600078e  slot=13  params: channel
    public void setChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600078f  slot=14  params: subchannel
    public void setSubChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000790  slot=15  params: cutomMap
    public void initCustomMap(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000791  slot=16  params: customData, placementID
    public void setCustomDataForPlacementID(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000792  slot=17  params: isDebug
    public void setLogDebug(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000793  slot=18  params: -
    public void getGDPRLevel() { throw new System.NotImplementedException(); }
    // token 0x06000794  slot=19  params: -
    public void isEUTraffic() { throw new System.NotImplementedException(); }
    // token 0x06000795  slot=20  params: deniedInfo
    public void deniedUploadDeviceInfo(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200011f  typeIndex=5062
public class UnityBannerClient {
    // token 0x06000797  slot=4  params: unitId, mapJson
    public void loadBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000798  slot=5  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000799  slot=6  params: unitId, position
    public void showBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600079a  slot=7  params: unitId, rect
    // [同名重载，参数类型未知] public void showBannerAd(object arg0, object arg1)
    // token 0x0600079b  slot=8  params: unitId
    public void cleanBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600079c  slot=9  params: unitId
    public void hideBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600079d  slot=10  params: unitId
    public void showBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600079e  slot=11  params: unitId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000120  typeIndex=5063
public class UnityInterstitialClient {
    // token 0x060007a0  slot=4  params: unitId, mapJson
    public void loadInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007a1  slot=5  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007a2  slot=6  params: unitId
    public void hasInterstitialAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007a3  slot=7  params: unitId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007a4  slot=8  params: unitId, mapJson
    public void showInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007a5  slot=9  params: unitId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000121  typeIndex=5064
public class UnityNativeAdClient {
    // token 0x060007a7  slot=4  params: unitId, mapJson
    public void loadNativeAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007a8  slot=5  params: unitId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007a9  slot=6  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007aa  slot=7  params: unitId, anyThinkNativeAdView
    public void renderAdToScene(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ab  slot=8  params: unitId, anyThinkNativeAdView
    public void cleanAdView(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ac  slot=9  params: unitId, anyThinkNativeAdView
    public void onApplicationForces(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ad  slot=10  params: unitId, anyThinkNativeAdView
    public void onApplicationPasue(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ae  slot=11  params: unitId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007af  slot=65535  params: unitid, mapJson
    public void setLocalExtra(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000122  typeIndex=5065
public class UnityNativeBannerAdClient {
    // token 0x060007b1  slot=4  params: unitId, mapJson
    public void loadAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007b2  slot=5  params: unitId
    public void adReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007b3  slot=6  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007b4  slot=7  params: unitId, rect, pairs
    public void showAd(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060007b5  slot=8  params: unitId
    public void removeAd(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000123  typeIndex=5066
public class UnityRewardedVideoAdClient {
    // token 0x060007b7  slot=4  params: unitId, mapJson
    public void loadVideoAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007b8  slot=5  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007b9  slot=6  params: unitId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007ba  slot=7  params: unitId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007bb  slot=8  params: unitId, userId, customData
    public void setUserData(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060007bc  slot=9  params: unitId, mapJson
    public void showAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007bd  slot=10  params: unitId
    public void cleanAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007be  slot=11  params: unitId
    public void onApplicationForces(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007bf  slot=12  params: unitId
    public void onApplicationPasue(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007c0  slot=13  params: unitId, json
    public void addsetting(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

}
