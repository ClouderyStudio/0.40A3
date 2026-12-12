// ===== 反推签名桩 / IL2CPP v24 global-metadata.dat =====
// 命名空间: AnyThinkAds.Android
// 由明文元数据反推：仅类型名、方法名、参数名与 metadata token，
// 不含原实现、返回类型与参数类型（TypeIndex 需 GameAssembly.dll registration 解析）。
// 用途：工程骨架编译、符号定位、按玩法逐项补写实现。禁止当作原源码使用。

namespace AnyThinkAds_Android {

// typedef token 0x02000125  typeIndex=5071
public class ATBannerAdClient {
    // token 0x060007c5  slot=6  params: placementId, mapJson
    public void loadBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007c6  slot=7  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007c7  slot=8  params: placementId, position
    public void showBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007c8  slot=9  params: placementId, rect
    // [同名重载，参数类型未知] public void showBannerAd(object arg0, object arg1)
    // token 0x060007c9  slot=10  params: placementId
    public void cleanBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007ca  slot=11  params: placementId
    public void hideBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007cb  slot=12  params: placementId
    public void showBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007cc  slot=13  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007cd  slot=65535  params: placementId
    public void onBannerLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007ce  slot=65535  params: placementId, code, error
    public void onBannerFailed(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060007cf  slot=65535  params: placementId, callbackJson
    public void onBannerClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007d0  slot=65535  params: placementId, callbackJson
    public void onBannerShow(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007d1  slot=65535  params: placementId, callbackJson
    public void onBannerClose(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007d2  slot=65535  params: placementId, callbackJson
    public void onBannerAutoRefreshed(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007d3  slot=65535  params: placementId, code, msg
    public void onBannerAutoRefreshFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000126  typeIndex=5072
public class ATInterstitialAdClient {
    // token 0x060007d5  slot=6  params: placementId, mapJson
    public void loadInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007d6  slot=7  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007d7  slot=8  params: placementId
    public void hasInterstitialAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007d8  slot=9  params: placementId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007d9  slot=10  params: placementId, jsonmap
    public void showInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007da  slot=11  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007db  slot=65535  params: placementId
    public void onApplicationForces(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007dc  slot=65535  params: placementId
    public void onApplicationPasue(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007dd  slot=65535  params: placementId
    public void onInterstitialAdLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007de  slot=65535  params: placementId, code, error
    public void onInterstitialAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060007df  slot=65535  params: placementId, callbackJson
    public void onInterstitialAdVideoStart(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007e0  slot=65535  params: placementId, callbackJson
    public void onInterstitialAdVideoEnd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007e1  slot=65535  params: placementId, code, error
    public void onInterstitialAdVideoError(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060007e2  slot=65535  params: placementId, callbackJson
    public void onInterstitialAdClose(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007e3  slot=65535  params: placementId, callbackJson
    public void onInterstitialAdClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007e4  slot=65535  params: placementId, callbackJson
    public void onInterstitialAdShow(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000127  typeIndex=5073
public class ATNativeAdClient {
    // token 0x060007e6  slot=6  params: placementId, mapJson
    public void loadNativeAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007e7  slot=7  params: placementId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007e8  slot=8  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007e9  slot=9  params: placementId, anyThinkNativeAdView
    public void renderAdToScene(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ea  slot=10  params: placementId, anyThinkNativeAdView
    public void cleanAdView(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007eb  slot=11  params: placementId, anyThinkNativeAdView
    public void onApplicationForces(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ec  slot=12  params: placementId, anyThinkNativeAdView
    public void onApplicationPasue(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ed  slot=13  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007ee  slot=65535  params: placementId, callbackJson
    public void onAdImpressed(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007ef  slot=65535  params: placementId, callbackJson
    public void onAdClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007f0  slot=65535  params: placementId
    public void onAdVideoStart(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007f1  slot=65535  params: placementId
    public void onAdVideoEnd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007f2  slot=65535  params: placementId, progress
    public void onAdVideoProgress(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007f3  slot=65535  params: placementId, callbackJson
    public void onAdCloseButtonClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007f4  slot=65535  params: placementId
    public void onNativeAdLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007f5  slot=65535  params: placementId, code, msg
    public void onNativeAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000128  typeIndex=5074
public class ATNativeBannerAdClient {
    // token 0x060007f7  slot=4  params: placementId, mapJson
    public void loadAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060007f8  slot=5  params: placementId
    public void adReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007f9  slot=6  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007fa  slot=7  params: placementId, rect, pairs
    public void showAd(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060007fb  slot=8  params: placementId
    public void removeAd(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000129  typeIndex=5075
public class ATNetTrafficListener {
    // token 0x060007fd  slot=65535  params: isEu
    public void onResultCallback(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060007fe  slot=65535  params: s
    public void onErrorCallback(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200012a  typeIndex=5076
public class ATRewardedVideoAdClient {
    // token 0x06000800  slot=6  params: placementId, mapJson
    public void loadVideoAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000801  slot=7  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000802  slot=8  params: placementId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000803  slot=9  params: placementId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000804  slot=10  params: placementId, userId, customData
    public void setUserData(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000805  slot=11  params: placementId, scenario
    public void showAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000806  slot=15  params: placementId, json
    public void addsetting(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000807  slot=12  params: placementId
    public void cleanAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000808  slot=13  params: placementId
    public void onApplicationForces(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000809  slot=14  params: placementId
    public void onApplicationPasue(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600080a  slot=65535  params: placementId
    public void onRewardedVideoAdLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600080b  slot=65535  params: placementId, code, error
    public void onRewardedVideoAdFailed(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x0600080c  slot=65535  params: placementId, callbackJson
    public void onRewardedVideoAdPlayStart(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600080d  slot=65535  params: placementId, callbackJson
    public void onRewardedVideoAdPlayEnd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600080e  slot=65535  params: placementId, code, error
    public void onRewardedVideoAdPlayFailed(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x0600080f  slot=65535  params: placementId, isRewarded, callbackJson
    public void onRewardedVideoAdClosed(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000810  slot=65535  params: placementId, callbackJson
    public void onRewardedVideoAdPlayClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000811  slot=65535  params: placementId, callbackJson
    public void onReward(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200012b  typeIndex=5077
public class ATSDKAPIClient {
    // token 0x06000813  slot=6  params: appId, appKey
    public void initSDK(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000814  slot=7  params: appId, appKey, listener
    public void initSDK(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000815  slot=8  params: listener
    public void getUserLocation(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000816  slot=9  params: level
    public void setGDPRLevel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000817  slot=10  params: -
    public void showGDPRAuth() { throw new System.NotImplementedException(); }
    // token 0x06000818  slot=15  params: channel
    public void setChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000819  slot=16  params: subchannel
    public void setSubChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600081a  slot=17  params: jsonMap
    public void initCustomMap(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600081b  slot=18  params: customData, placementID
    public void setCustomDataForPlacementID(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600081c  slot=19  params: isDebug
    public void setLogDebug(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600081d  slot=12  params: -
    public void setPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x0600081e  slot=14  params: -
    public void clearPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x0600081f  slot=13  params: -
    public void purchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x06000820  slot=11  params: networkType, mapJson
    public void addNetworkGDPRInfo(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000821  slot=65535  params: appid
    public void initSDKSuccess(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000822  slot=65535  params: appid, message
    public void initSDKError(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000823  slot=20  params: -
    public void getGDPRLevel() { throw new System.NotImplementedException(); }
    // token 0x06000824  slot=21  params: -
    public void isEUTraffic() { throw new System.NotImplementedException(); }
    // token 0x06000825  slot=22  params: deniedInfoString
    public void deniedUploadDeviceInfo(object arg0) { throw new System.NotImplementedException(); }
}

}
