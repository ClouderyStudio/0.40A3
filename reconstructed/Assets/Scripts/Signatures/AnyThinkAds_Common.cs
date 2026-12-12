// ===== 反推签名桩 / IL2CPP v24 global-metadata.dat =====
// 命名空间: AnyThinkAds.Common
// 由明文元数据反推：仅类型名、方法名、参数名与 metadata token，
// 不含原实现、返回类型与参数类型（TypeIndex 需 GameAssembly.dll registration 解析）。
// 用途：工程骨架编译、符号定位、按玩法逐项补写实现。禁止当作原源码使用。

namespace AnyThinkAds_Common {

// typedef token 0x0200012c  typeIndex=5078
public class IATBannerAdClient {
    // token 0x06000826  slot=0  params: placementId, mapJson
    public void loadBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000827  slot=1  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000828  slot=2  params: placementId, position
    public void showBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000829  slot=3  params: placementId, rect
    // [同名重载，参数类型未知] public void showBannerAd(object arg0, object arg1)
    // token 0x0600082a  slot=4  params: placementId
    public void cleanBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600082b  slot=5  params: placementId
    public void hideBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600082c  slot=6  params: placementId
    public void showBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600082d  slot=7  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200012d  typeIndex=5079
public class IATInterstitialAdClient {
    // token 0x0600082e  slot=0  params: placementId, mapJson
    public void loadInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600082f  slot=1  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000830  slot=2  params: placementId
    public void hasInterstitialAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000831  slot=3  params: placementId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000832  slot=4  params: placementId, mapJson
    public void showInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000833  slot=5  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200012e  typeIndex=5080
public class IATNativeAdClient {
    // token 0x06000834  slot=0  params: placementId, mapJson
    public void loadNativeAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000835  slot=1  params: placementId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000836  slot=2  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000837  slot=3  params: placementId, anyThinkNativeAdView
    public void renderAdToScene(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000838  slot=4  params: placementId, anyThinkNativeAdView
    public void cleanAdView(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000839  slot=5  params: placementId, anyThinkNativeAdView
    public void onApplicationForces(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600083a  slot=6  params: placementId, anyThinkNativeAdView
    public void onApplicationPasue(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600083b  slot=7  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200012f  typeIndex=5081
public class IATNativeBannerAdClient {
    // token 0x0600083c  slot=0  params: placementId, mapJson
    public void loadAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600083d  slot=1  params: placementId
    public void adReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600083e  slot=2  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600083f  slot=3  params: placementId, rect, pairs
    public void showAd(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000840  slot=4  params: placementId
    public void removeAd(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000130  typeIndex=5082
public class IATRewardedVideoAdClient {
    // token 0x06000841  slot=0  params: placementId, mapJson
    public void loadVideoAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000842  slot=1  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000843  slot=2  params: placementId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000844  slot=3  params: placementId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000845  slot=4  params: placementId, userId, customData
    public void setUserData(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000846  slot=5  params: placementId, mapJson
    public void showAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000847  slot=6  params: placementId
    public void cleanAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000848  slot=7  params: placementId
    public void onApplicationForces(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000849  slot=8  params: placementId
    public void onApplicationPasue(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600084a  slot=9  params: placementId, json
    public void addsetting(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000131  typeIndex=5083
public class IATSDKAPIClient {
    // token 0x0600084b  slot=0  params: appId, appKey
    public void initSDK(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600084c  slot=1  params: appId, appKey, listener
    public void initSDK(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x0600084d  slot=2  params: listener
    public void getUserLocation(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600084e  slot=3  params: level
    public void setGDPRLevel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600084f  slot=4  params: -
    public void showGDPRAuth() { throw new System.NotImplementedException(); }
    // token 0x06000850  slot=5  params: networkType, mapJson
    public void addNetworkGDPRInfo(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000851  slot=6  params: -
    public void setPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x06000852  slot=7  params: -
    public void purchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x06000853  slot=8  params: -
    public void clearPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x06000854  slot=9  params: channel
    public void setChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000855  slot=10  params: subchannel
    public void setSubChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000856  slot=11  params: cutomMap
    public void initCustomMap(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000857  slot=12  params: customData, placementID
    public void setCustomDataForPlacementID(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000858  slot=13  params: isDebug
    public void setLogDebug(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000859  slot=14  params: -
    public void getGDPRLevel() { throw new System.NotImplementedException(); }
    // token 0x0600085a  slot=15  params: -
    public void isEUTraffic() { throw new System.NotImplementedException(); }
    // token 0x0600085b  slot=16  params: deniedInfo
    public void deniedUploadDeviceInfo(object arg0) { throw new System.NotImplementedException(); }
}

}
