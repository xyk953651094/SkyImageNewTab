import React, {useState} from "react";
import {
    Card,
    Divider,
    Form,
    Input,
    message,
    Radio,
    Select,
    Slider,
    Space,
    Switch,
    Typography
} from "antd";
import type {RadioChangeEvent} from "antd";
import {
    IdcardOutlined,
    RedoOutlined,
    SettingOutlined
} from "@ant-design/icons";
import {PreferenceInterface, ThemeInterface} from "../../TypeScripts/PublicInterface";
import {createThemedMessage} from "../../TypeScripts/PublicFunctions";
import {getExtensionStorage, setExtensionStorage, clearExtensionStorage} from "../../TypeScripts/StorageFunctions";
import {defaultPreference, fontFamilyLabels} from "../../TypeScripts/PublicConstants";
import {HoverButton} from "../PublicComponents/PublicButton";
import {PublicModal} from "../PublicComponents/PublicModal";

const {Text} = Typography;

const RESET_COOLDOWN_MS = 60 * 1000;

// 组件显示开关
type ComponentSwitchKey = "showGreet" | "showWeather" | "showTodo" | "showCountdown" | "showFocus" | "showSearch";
const componentSwitches: { key: ComponentSwitchKey; label: string }[] = [
    {key: "showGreet", label: "问候"},
    {key: "showWeather", label: "天气"},
    {key: "showTodo", label: "待办"},
    {key: "showCountdown", label: "倒数日"},
    {key: "showFocus", label: "专注"},
    {key: "showSearch", label: "搜索框和快速链接"},
];

interface MenuPreferenceComponentProps {
    theme: ThemeInterface;
    preference: PreferenceInterface;
    getPreference: React.Dispatch<React.SetStateAction<PreferenceInterface>>;
}

function MenuPreferenceComponent(props: MenuPreferenceComponentProps) {
    const {theme, preference, getPreference} = props;
    const [formDisabled, setFormDisabled] = useState<boolean>(false);
    const [activeModal, setActiveModal] = useState<"resetPreference" | "clearStorage" | "accessKey" | null>(null);
    const [tempAccessKey, setTempAccessKey] = useState<string>("");
    const themedMessage = createThemedMessage(theme, preference.fontFamily, message);
    const disableImageTopic = preference.customTopic;
    
    function refreshWindow() {
        setTimeout(() => {
            window.location.reload();
        }, 1000);
    }
    
    // 只拼新偏好、不写存储，供输入过程与“先落库再 apply”的场景各自决定时机
    function changePreference(data: Partial<PreferenceInterface>) {
        return {...preference, ...data};
    }
    
    // 修改偏好设置
    function updatePreference(data: Partial<PreferenceInterface>) {
        const newPreference = {...preference, ...data};
        getPreference(newPreference);
        setExtensionStorage("preference", newPreference);
    }
    
    function topicRadioOnChange(e: RadioChangeEvent) {
        const isCustom = e.target.value;
        updatePreference({
            customTopic: isCustom,
            imageTopics: isCustom ? [] : [...defaultPreference.imageTopics]
        });
    }
    
    async function checkCooldownThen(callback: () => void) {
        const [resetTimeStampStorage] = await getExtensionStorage(["lastPreferenceResetTime"]);
        if (resetTimeStampStorage && Date.now() - resetTimeStampStorage < RESET_COOLDOWN_MS) {
            themedMessage.error("操作过于频繁，请稍后再试");
        } else {
            callback();
        }
    }
    
    // 预设主题
    function imageTopicsSelectOnChange(selectedValues: string[]) {
        updatePreference({imageTopics: selectedValues});
        
        themedMessage.success("已更新主题，下次更新图片时生效");
        if (selectedValues.length === 0) {
            themedMessage.info("全不选与全选的效果一样");
        }
    }
    
    // 自定主题
    function customTopicInputOnChange(e: React.ChangeEvent<HTMLInputElement>) {
        const value = e.target.value;
        // 输入过程中只更新状态保持受控，逐字符写 storage 没有意义
        getPreference(changePreference({imageTopics: value ? [value] : []}));
    }
    
    // 回车或失焦才落库
    function saveCustomTopic() {
        const value = preference.imageTopics[0] || "";
        setExtensionStorage("preference", preference);
        if (value) {
            themedMessage.success("已保存主题：" + value + "，下次更新图片时生效");
        }
    }
    
    // 自定密钥
    async function saveAccessKey() {
        const value = tempAccessKey.trim();
        const newPreference = changePreference({accessKey: value});
        // setExtensionStorage 内部吞掉异常，只能靠返回值判断写入是否成功
        if (!await setExtensionStorage("preference", newPreference)) {
            themedMessage.error("保存失败，请重试");
            return;
        }
        getPreference(newPreference);
        if (value) {
            themedMessage.success("已保存访问密钥，下次获取图片时生效");
        } else {
            themedMessage.info("已清除自定义密钥，将使用默认密钥");
        }
    }

    function accessKeyOkBtnOnClick() {
        saveAccessKey();
        setActiveModal(null);
    }

    function accessKeyCancelBtnOnClick() {
        setTempAccessKey("");
        setActiveModal(null);
    }
    
    // 壁纸亮度
    function imageBrightnessSliderOnChange(value: number) {
        updatePreference({imageBrightness: value});
    }
    
    // 图片质量
    function imageHighQualitySwitchOnChange(checked: boolean) {
        updatePreference({imageHighQuality: checked});
        themedMessage.success(checked ? "已开启高清图片" : "已关闭高清图片");
    }
    
    // 鼠标视差
    function imageParallaxSwitchOnChange(checked: boolean) {
        updatePreference({imageParallax: checked});
        themedMessage.success(checked ? "已开启鼠标视差效果" : "已关闭鼠标视差效果");
    }
    
    // 组件显示
    function componentSwitchOnChange(key: ComponentSwitchKey, checked: boolean) {
        updatePreference({[key]: checked});
    }

    // 字体类型
    function fontFamilySelectOnChange(value: PreferenceInterface["fontFamily"]) {
        updatePreference({fontFamily: value});
        themedMessage.success("已更换字体类型");
    }
    
    // 重置设置
    function resetPreferenceBtnOnClick() {
        checkCooldownThen(() => setActiveModal("resetPreference"));
    }
    
    function resetPreferenceOkBtnOnClick() {
        setFormDisabled(true);
        setActiveModal(null);
        setExtensionStorage("preference", defaultPreference);
        setExtensionStorage("lastPreferenceResetTime", Date.now());
        themedMessage.success("已重置设置，一秒后刷新页面");
        refreshWindow();
    }
    
    function resetPreferenceCancelBtnOnClick() {
        setActiveModal(null);
    }
    
    // 重置插件
    function clearStorageBtnOnClick() {
        checkCooldownThen(() => setActiveModal("clearStorage"));
    }
    
    async function clearStorageOkBtnOnClick() {
        setFormDisabled(true);
        setActiveModal(null);
        // clear 和后面两次写入都是异步的，不等 clear 完成就可能把刚写入的默认偏好一起清掉
        await clearExtensionStorage();
        setExtensionStorage("preference", defaultPreference);
        setExtensionStorage("lastPreferenceResetTime", Date.now());
        themedMessage.success("已重置插件，一秒后刷新页面");
        refreshWindow();
    }
    
    function clearStorageCancelBtnOnClick() {
        setActiveModal(null);
    }
    
    return (
        <>
            <Card title={"偏好设置"} extra={<SettingOutlined/>}
                  styles={{
                      root: {backgroundColor: theme.secondaryColor, borderColor: theme.secondaryFontColor},
                      header: {color: theme.secondaryFontColor, borderColor: theme.secondaryFontColor},
                      extra: {color: theme.secondaryFontColor}
                  }}>
                <Form layout={"vertical"} disabled={formDisabled}
                      styles={{
                          label: {color: theme.secondaryFontColor},
                          extra: {color: theme.secondaryFontColor}
                      }}>
                    <Form.Item label={"主题类型"}>
                        <Radio.Group
                            value={preference.customTopic}
                            size={"large"}
                            onChange={topicRadioOnChange}
                        >
                            <Radio value={false} styles={{
                                icon: {backgroundColor: preference.customTopic ? undefined : theme.primaryColor},
                                label: {color: theme.secondaryFontColor}
                            }}>{"预设主题"}</Radio>
                            <Radio value={true} styles={{
                                icon: {backgroundColor: preference.customTopic ? theme.primaryColor : undefined},
                                label: {color: theme.secondaryFontColor}
                            }}>{"自定主题"}</Radio>
                        </Radio.Group>
                    </Form.Item>
                    {!disableImageTopic && (
                        <Form.Item label={"预设主题（可多选）"} extra={"刷新间隔为 1 小时"}>
                            <Select<string[]> size={"large"} mode="multiple"
                                              value={preference.imageTopics}
                                              onChange={imageTopicsSelectOnChange}
                                              style={{width: "100%"}}
                                              styles={{
                                                  item: {backgroundColor: theme.secondaryColor},
                                                  itemContent: {color: theme.secondaryFontColor},
                                                  itemRemove: {color: theme.secondaryFontColor},
                                              }}
                                              options={[
                                                  {value: "Fzo3zuOHN6w", label: "旅行"},
                                                  {value: "bo8jQKTaE0Y", label: "壁纸"},
                                                  {value: "CDwuwXJAbEw", label: "3D渲染"},
                                                  {value: "iUIsnVtjB0Y", label: "纹理"},
                                                  {value: "qPYsDzvJOYc", label: "创意"},
                                                  {value: "M8jVbLbTRws", label: "建筑"},
                                                  {value: "6sMVjTLSkeQ", label: "自然"},
                                                  {value: "S4MKLAsBB74", label: "时尚美妆"},
                                                  {value: "hmenvQhUmxM", label: "胶片"},
                                                  {value: "towJZFskpGg", label: "人物"},
                                                  {value: "xHxYTMHLgOc", label: "街头摄影"},
                                                  {value: "Jpg6Kidl-Hk", label: "动物"},
                                              ]}
                            />
                        </Form.Item>
                    )}
                    
                    {disableImageTopic && (
                        <Form.Item label={"自定主题"} extra={"实际图片可能与主题不符，刷新间隔为 1 小时"}>
                            <Input size={"large"} placeholder="请输入自定主题，回车保存"
                                   value={preference.imageTopics[0] || ""}
                                   onChange={customTopicInputOnChange}
                                   onBlur={saveCustomTopic}
                                   onPressEnter={saveCustomTopic}
                            />
                        </Form.Item>
                    )}
                    <Form.Item label={"字体类型"}>
                        <Select
                            style={{width: "100%"}}
                            value={preference.fontFamily}
                            onChange={fontFamilySelectOnChange}
                            options={(Object.keys(fontFamilyLabels) as PreferenceInterface["fontFamily"][])
                                .map(value => ({value, label: fontFamilyLabels[value]}))}
                            size={"large"}
                        />
                    </Form.Item>
                    <Form.Item label={"壁纸亮度"} extra={"降低亮度可减少强光刺眼，1 为原始亮度"}>
                        <Slider
                            min={0}
                            max={1}
                            step={0.1}
                            value={preference.imageBrightness}
                            onChange={imageBrightnessSliderOnChange}
                            styles={{
                                track: {backgroundColor: theme.primaryColor},
                            }}
                        />
                    </Form.Item>
                    <Form.Item label={"高清壁纸"} extra={"开启后将加载原始分辨率图片，加载时间可能更长"}>
                        <Switch
                            checkedChildren="已开启"
                            unCheckedChildren="已关闭"
                            checked={preference.imageHighQuality}
                            onChange={imageHighQualitySwitchOnChange}
                            styles={{
                                root: {backgroundColor: preference.imageHighQuality ? theme.primaryColor : ""},
                                content: {color: preference.imageHighQuality ? theme.primaryFontColor : ""}
                            }}
                        />
                    </Form.Item>
                    <Form.Item label={"鼠标视差"} extra={"开启后壁纸会随鼠标轻微偏移，营造立体感"}>
                        <Switch
                            checkedChildren="已开启"
                            unCheckedChildren="已关闭"
                            checked={preference.imageParallax}
                            onChange={imageParallaxSwitchOnChange}
                            styles={{
                                root: {backgroundColor: preference.imageParallax ? theme.primaryColor : ""},
                                content: {color: preference.imageParallax ? theme.primaryFontColor : ""}
                            }}
                        />
                    </Form.Item>
                    <Form.Item label={"访问密钥（实验性功能，可能存在问题）"} extra={"使用自己的 Access Key，可解除切换频率限制"}>
                        <HoverButton theme={theme} icon={<IdcardOutlined/>}
                                     onClick={() => {
                                         setTempAccessKey(preference.accessKey);
                                         setActiveModal("accessKey");
                                     }}>
                            自定义 Unsplash Access Key
                        </HoverButton>
                    </Form.Item>
                    <Divider style={{borderColor: theme.secondaryFontColor}}/>
                    {componentSwitches.map(({key, label}) => (
                        <Form.Item key={key} label={`${label}组件`} extra={`开启后展示${label}组件`}>
                            <Switch
                                checkedChildren="已开启"
                                unCheckedChildren="已关闭"
                                checked={preference[key]}
                                onChange={(checked) => componentSwitchOnChange(key, checked)}
                                styles={{
                                    root: {backgroundColor: preference[key] ? theme.primaryColor : ""},
                                    content: {color: preference[key] ? theme.primaryFontColor : ""}
                                }}
                            />
                        </Form.Item>
                    ))}
                    <Divider style={{borderColor: theme.secondaryFontColor}}/>
                    <Form.Item label={"危险设置"} extra={"出现异常时可尝试重置设置或插件"}>
                        <Space>
                            <HoverButton theme={theme} icon={<RedoOutlined/>} onClick={resetPreferenceBtnOnClick}>
                                重置设置
                            </HoverButton>
                            <HoverButton theme={theme} icon={<RedoOutlined/>} onClick={clearStorageBtnOnClick}>
                                重置插件
                            </HoverButton>
                        </Space>
                    </Form.Item>
                </Form>
            </Card>
            
            <PublicModal
                theme={theme}
                open={activeModal === "resetPreference"}
                titleText={"确定重置设置？"}
                titleIcon={<RedoOutlined style={{color: theme.secondaryFontColor, fontSize: "16px"}}/>}
                onOk={resetPreferenceOkBtnOnClick}
                onCancel={resetPreferenceCancelBtnOnClick}
            >
                <Text style={{color: theme.secondaryFontColor, fontSize: "16px"}}>
                    {"将设置项重置为默认值"}
                </Text>
            </PublicModal>
            <PublicModal
                theme={theme}
                open={activeModal === "clearStorage"}
                titleText={"确定重置插件？"}
                titleIcon={<RedoOutlined style={{color: theme.secondaryFontColor, fontSize: "16px"}}/>}
                onOk={clearStorageOkBtnOnClick}
                onCancel={clearStorageCancelBtnOnClick}
            >
                <Text style={{color: theme.secondaryFontColor, fontSize: "16px"}}>
                    {"将设置项重置为默认值，并删除其他数据"}
                </Text>
            </PublicModal>
            <PublicModal
                theme={theme}
                open={activeModal === "accessKey"}
                titleText={"自定义 Unsplash Access Key"}
                titleIcon={<IdcardOutlined style={{color: theme.secondaryFontColor, fontSize: "16px"}}/>}
                onOk={accessKeyOkBtnOnClick}
                onCancel={accessKeyCancelBtnOnClick}
            >
                <Input.TextArea
                    rows={3}
                    placeholder="请输入你的 Unsplash Access Key，留空则使用默认密钥"
                    autoSize={{ minRows: 1, maxRows: 5 }}
                    value={tempAccessKey}
                    onChange={(e) => setTempAccessKey(e.target.value)}
                    allowClear
                />
                <Text style={{color: theme.secondaryFontColor, fontSize: "12px", marginTop: "8px", display: "block"}}>
                    {"前往 unsplash.com/developers 申请专属 Access Key"}
                </Text>
            </PublicModal>
        </>
    );
}

export default React.memo(MenuPreferenceComponent);
