// ===== 反推签名桩 / IL2CPP v24 global-metadata.dat =====
// 命名空间: AnyThinkAds.Api
// 由明文元数据反推：仅类型名、方法名、参数名与 metadata token，
// 不含原实现、返回类型与参数类型（TypeIndex 需 GameAssembly.dll registration 解析）。
// 用途：工程骨架编译、符号定位、按玩法逐项补写实现。禁止当作原源码使用。

namespace AnyThinkAds_Api {

// typedef token 0x02000132  typeIndex=5084
public class ATBannerAdLoadingExtra {
}

// typedef token 0x02000133  typeIndex=5085
public class ATBannerAd {
    // token 0x0600085f  slot=65535  params: -
    public void get_Instance() { throw new System.NotImplementedException(); }
    // token 0x06000860  slot=65535  params: placementId, pairs
    public void loadBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000861  slot=65535  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000862  slot=65535  params: placementId, rect
    public void showBannerAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000863  slot=65535  params: placementId, position
    // [同名重载，参数类型未知] public void showBannerAd(object arg0, object arg1)
    // token 0x06000864  slot=65535  params: placementId
    public void showBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000865  slot=65535  params: placementId
    public void hideBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000866  slot=65535  params: placementId
    public void cleanBannerAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000867  slot=65535  params: -
    public void GetATBannerAdClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x02000134  typeIndex=5086
public class ATBannerAdListener {
    // token 0x06000869  slot=0  params: placementId
    public void onAdLoad(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600086a  slot=1  params: placementId, code, message
    public void onAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x0600086b  slot=2  params: placementId, callbackInfo
    public void onAdImpress(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600086c  slot=3  params: placementId, callbackInfo
    public void onAdClick(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600086d  slot=4  params: placementId, callbackInfo
    public void onAdAutoRefresh(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600086e  slot=5  params: placementId, code, message
    public void onAdAutoRefreshFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x0600086f  slot=6  params: placementId
    public void onAdClose(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000870  slot=7  params: placementId, callbackInfo
    public void onAdCloseButtonTapped(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000135  typeIndex=5087
public class ATCallbackInfo {
    // token 0x06000872  slot=65535  params: -
    public void getOriginJSONString() { throw new System.NotImplementedException(); }
    // token 0x06000873  slot=65535  params: -
    public void toDictionary() { throw new System.NotImplementedException(); }
}

// typedef token 0x02000136  typeIndex=5088
public class ATConst {
}

// typedef token 0x02000137  typeIndex=5091
public class ATInterstitialAd {
    // token 0x06000876  slot=65535  params: -
    public void get_Instance() { throw new System.NotImplementedException(); }
    // token 0x06000877  slot=65535  params: placementId, pairs
    public void loadInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000878  slot=65535  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000879  slot=65535  params: placementId
    public void hasInterstitialAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600087a  slot=65535  params: placementId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600087b  slot=65535  params: placementId
    public void showInterstitialAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600087c  slot=65535  params: placementId, pairs
    public void showInterstitialAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600087d  slot=65535  params: -
    public void GetATInterstitialAdClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x02000138  typeIndex=5092
public class ATInterstitialAdListener {
    // token 0x0600087f  slot=0  params: placementId
    public void onInterstitialAdLoad(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000880  slot=1  params: placementId, code, message
    public void onInterstitialAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000881  slot=2  params: placementId, callbackInfo
    public void onInterstitialAdShow(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000882  slot=3  params: placementId
    public void onInterstitialAdFailedToShow(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000883  slot=4  params: placementId, callbackInfo
    public void onInterstitialAdClose(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000884  slot=5  params: placementId, callbackInfo
    public void onInterstitialAdClick(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000885  slot=6  params: placementId, callbackInfo
    public void onInterstitialAdStartPlayingVideo(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000886  slot=7  params: placementId, callbackInfo
    public void onInterstitialAdEndPlayingVideo(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000887  slot=8  params: placementId, code, message
    public void onInterstitialAdFailedToPlayVideo(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000139  typeIndex=5093
public class ATNativeAdLoadingExtra {
}

// typedef token 0x0200013a  typeIndex=5094
public class ATNativeAd {
    // token 0x0600088b  slot=65535  params: -
    public void get_Instance() { throw new System.NotImplementedException(); }
    // token 0x0600088c  slot=65535  params: placementId, pairs
    public void loadNativeAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600088d  slot=65535  params: placementId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600088e  slot=65535  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600088f  slot=65535  params: placementId, anyThinkNativeAdView
    public void renderAdToScene(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000890  slot=65535  params: placementId, anyThinkNativeAdView
    public void cleanAdView(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000891  slot=65535  params: placementId, anyThinkNativeAdView
    public void onApplicationForces(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000892  slot=65535  params: placementId, anyThinkNativeAdView
    public void onApplicationPasue(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000893  slot=65535  params: placementId
    public void cleanCache(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000894  slot=65535  params: -
    public void GetATNativeAdClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x0200013b  typeIndex=5095
public class ATNativeAdListener {
    // token 0x06000896  slot=0  params: placementId
    public void onAdLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x06000897  slot=1  params: placementId, code, message
    public void onAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x06000898  slot=2  params: placementId, callbackInfo
    public void onAdImpressed(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x06000899  slot=3  params: placementId, callbackInfo
    public void onAdClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600089a  slot=4  params: placementId
    public void onAdVideoStart(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600089b  slot=5  params: placementId
    public void onAdVideoEnd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x0600089c  slot=6  params: placementId, progress
    public void onAdVideoProgress(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x0600089d  slot=7  params: placementId, callbackInfo
    public void onAdCloseButtonClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x0200013c  typeIndex=5096
public class ATNativeAdView {
    // token 0x0600089f  slot=65535  params: -
    public void toJSON() { throw new System.NotImplementedException(); }
}

// typedef token 0x0200013d  typeIndex=5097
public class ATNativeBannerAdShowingExtra {
}

// typedef token 0x0200013e  typeIndex=5098
public class ATNativeBannerAd {
    // token 0x060008a3  slot=65535  params: -
    public void get_Instance() { throw new System.NotImplementedException(); }
    // token 0x060008a4  slot=65535  params: placementId, pairs
    public void loadAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008a5  slot=65535  params: placementId
    public void adReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008a6  slot=65535  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008a7  slot=65535  params: placementId, rect, pairs
    public void showAd(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008a8  slot=65535  params: placementId
    public void removeAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008a9  slot=65535  params: -
    public void GetATNativeBannerAdClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x0200013f  typeIndex=5099
public class ATNativeBannerAdListener {
    // token 0x060008ab  slot=0  params: placementId
    public void onAdLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008ac  slot=1  params: placementId, code, message
    public void onAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008ad  slot=2  params: placementId, callbackInfo
    public void onAdImpressed(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008ae  slot=3  params: placementId, callbackInfo
    public void onAdClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008af  slot=4  params: placementId, callbackInfo
    public void onAdAutoRefresh(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008b0  slot=5  params: placementId, code, message
    public void onAdAutoRefreshFailure(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008b1  slot=6  params: placementId
    public void onAdCloseButtonClicked(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000140  typeIndex=5100
public class ATNativeConfig {
}

// typedef token 0x02000141  typeIndex=5101
public class ATNativeItemProperty {
}

// typedef token 0x02000142  typeIndex=5102
public class ATRect {
}

// typedef token 0x02000143  typeIndex=5103
public class ATSize {
}

// typedef token 0x02000144  typeIndex=5104
public class ATRewardedVideo {
    // token 0x060008ba  slot=65535  params: -
    public void get_Instance() { throw new System.NotImplementedException(); }
    // token 0x060008bb  slot=65535  params: placementId, pairs
    public void loadVideoAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008bc  slot=65535  params: listener
    public void setListener(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008bd  slot=65535  params: placementId, pairs
    public void addsetting(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008be  slot=65535  params: placementId
    public void hasAdReady(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008bf  slot=65535  params: placementId
    public void checkAdStatus(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008c0  slot=65535  params: placementId, userId, customData
    public void setUserData(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008c1  slot=65535  params: placementId
    public void showAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008c2  slot=65535  params: placementId, pairs
    public void showAd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008c3  slot=65535  params: placementId
    public void cleanAd(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008c4  slot=65535  params: placementId
    public void onApplicationForces(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008c5  slot=65535  params: placementId
    public void onApplicationPasue(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008c6  slot=65535  params: -
    public void GetATRewardedClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x02000145  typeIndex=5105
public class ATRewardedVideoListener {
    // token 0x060008c8  slot=0  params: placementId
    public void onRewardedVideoAdLoaded(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008c9  slot=1  params: placementId, code, message
    public void onRewardedVideoAdLoadFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008ca  slot=2  params: placementId, callbackInfo
    public void onRewardedVideoAdPlayStart(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008cb  slot=3  params: placementId, callbackInfo
    public void onRewardedVideoAdPlayEnd(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008cc  slot=4  params: placementId, code, message
    public void onRewardedVideoAdPlayFail(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008cd  slot=5  params: placementId, isReward, callbackInfo
    public void onRewardedVideoAdPlayClosed(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008ce  slot=6  params: placementId, callbackInfo
    public void onRewardedVideoAdPlayClicked(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008cf  slot=7  params: placementId, callbackInfo
    public void onReward(object arg0, object arg1) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000146  typeIndex=5106
public class ATGetUserLocationListener {
    // token 0x060008d0  slot=0  params: location
    public void didGetUserLocation(object arg0) { throw new System.NotImplementedException(); }
}

// typedef token 0x02000147  typeIndex=5107
public class ATSDKAPI {
    // token 0x060008d1  slot=65535  params: appId, appKey
    public void initSDK(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008d2  slot=65535  params: appId, appKey, listener
    public void initSDK(object arg0, object arg1, object arg2) { throw new System.NotImplementedException(); }
    // token 0x060008d3  slot=65535  params: level
    public void setGDPRLevel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008d4  slot=65535  params: listener
    public void getUserLocation(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008d5  slot=65535  params: -
    public void getGDPRLevel() { throw new System.NotImplementedException(); }
    // token 0x060008d6  slot=65535  params: -
    public void isEUTraffic() { throw new System.NotImplementedException(); }
    // token 0x060008d7  slot=65535  params: channel
    public void setChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008d8  slot=65535  params: subChannel
    public void setSubChannel(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008d9  slot=65535  params: customMap
    public void initCustomMap(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008da  slot=65535  params: customData, placementID
    public void setCustomDataForPlacementID(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008db  slot=65535  params: -
    public void showGDPRAuth() { throw new System.NotImplementedException(); }
    // token 0x060008dc  slot=65535  params: -
    public void setPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x060008dd  slot=65535  params: -
    public void purchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x060008de  slot=65535  params: -
    public void clearPurchaseFlag() { throw new System.NotImplementedException(); }
    // token 0x060008df  slot=65535  params: isDebug
    public void setLogDebug(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008e0  slot=65535  params: networkType, dictionary
    public void addNetworkGDPRInfo(object arg0, object arg1) { throw new System.NotImplementedException(); }
    // token 0x060008e1  slot=65535  params: deniedInfo
    public void deniedUploadDeviceInfo(object arg0) { throw new System.NotImplementedException(); }
    // token 0x060008e2  slot=65535  params: -
    public void GetATSDKAPIClient() { throw new System.NotImplementedException(); }
}

// typedef token 0x02000148  typeIndex=5108
public class ATSDKInitListener {
    // token 0x060008e5  slot=0  params: -
    public void initSuccess() { throw new System.NotImplementedException(); }
    // token 0x060008e6  slot=1  params: message
    public void initFail(object arg0) { throw new System.NotImplementedException(); }
}

}
