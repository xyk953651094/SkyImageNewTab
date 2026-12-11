import {useEffect, useState, useCallback, useRef} from "react";
import {Col, ConfigProvider, Flex, Layout, notification, Row, Space, Typography} from "antd";
import zhCN from "antd/locale/zh_CN";
import "./StyleSheets/PublicStyles.scss"
import {themeFromColor} from "./TypeScripts/PublicFunctions";
import {getExtensionStorage, fixPreference, setExtensionStorage} from "./TypeScripts/StorageFunctions";
import {
    PreferenceInterface,
    ThemeInterface,
    UnsplashImageDataInterface,
    ImageHistoryItemInterface
} from "./TypeScripts/PublicInterface";
import {defaultPreference} from "./TypeScripts/PublicConstants";
import TodoComponent from "./Components/TodoComponent";
import DailyComponent from "./Components/CountdownComponent";
import FocusComponent from "./Components/FocusComponent";
import WallpaperComponent from "./Components/WallpaperComponent";
import MenuComponent from "./Components/MenuComponent";
import AuthorComponent from "./Components/AuthorComponent";
import HistoryComponent from "./Components/HistoryComponent";
import RefreshWallpaperComponent from "./Components/RefreshWallpaperComponent";
import GreetComponent from "./Components/GreetComponent";
import WeatherComponent from "./Components/WeatherComponent";
import defaultImageData from "./Assets/DefaultImages/defaultImageData-1.json";
import QuickLinkComponent from "./Components/QuickLinkComponent";
import SearchComponent from "./Components/SearchComponent";

const {Header, Content, Footer} = Layout;
const {Paragraph, Text} = Typography;

// 每次发版手动更新此数组
const updateNotes: string[] = [
    "优化问候组件",
    "修复已知问题，提升使用体验"
];

function App() {
    const [theme, setTheme] = useState<ThemeInterface>(() => themeFromColor(defaultImageData.color));
    const [imageData, setImageData] = useState<UnsplashImageDataInterface | null>(null);
    const [imageHistory, setImageHistory] = useState<ImageHistoryItemInterface[]>([]);
    const [preference, setPreference] = useState<PreferenceInterface>(defaultPreference);
    const [storageLoaded, setStorageLoaded] = useState(false);
    const hasNotifiedRef = useRef(false);
    
    const getImageData = useCallback((data: UnsplashImageDataInterface) => {
        setImageData(data);
        if (data.color !== null) {
            setTheme(themeFromColor(data.color));
        }
    }, []);
    
    // Effect 1：仅在组件挂载时从 storage 加载历史与偏好
    useEffect(() => {
        getExtensionStorage(["wallpaperHistory", "preference"]).then(([imageHistoryStorage, preferenceStorage]) => {
            if (imageHistoryStorage) {
                setImageHistory(imageHistoryStorage);
            }
            if (preferenceStorage) {
                setPreference(fixPreference(preferenceStorage));
            }
            setStorageLoaded(true);
        });
    }, []);
    
    // 版本更新通知：等首张壁纸加载完成后再弹，保证主题色和字体正确；加载失败则不弹、不记录版本，下次重试
    useEffect(() => {
        if (hasNotifiedRef.current || !imageData) {
            return;
        }
        hasNotifiedRef.current = true;
        const currentVersion = require("../package.json").version;
        getExtensionStorage(["lastNotifiedVersion"]).then(([lastNotifiedVersion]) => {
            if (lastNotifiedVersion !== currentVersion) {
                notification.open({
                    icon: null,
                    closable: false,
                    title: (lastNotifiedVersion === undefined ? "欢迎使用 V" : "已更新至版本 V") + currentVersion + "，更新内容：",
                    description: (
                        <Typography style={{marginBottom: 0}}>
                            <Paragraph>
                                <ul style={{marginBottom: 0}}>
                                    {updateNotes.map((note) => (
                                        <li key={note}>
                                            <Text style={{color: theme.secondaryFontColor}}>
                                                {note}
                                            </Text>
                                        </li>
                                    ))}
                                </ul>
                            </Paragraph>
                        </Typography>
                    ),
                    placement: "bottomLeft",
                    duration: 10,
                    styles : {
                        root: {backgroundColor: theme.secondaryColor, fontFamily: preference.fontFamily},
                        title: {color: theme.secondaryFontColor},
                        description: {color: theme.secondaryFontColor},
                    }
                });
                setExtensionStorage("lastNotifiedVersion", currentVersion);
            }
        });
    }, [imageData, theme, preference]);
    
    useEffect(() => {
        if (theme.primaryColor && theme.primaryFontColor) {
            document.body.style.backgroundColor = theme.primaryColor;
            document.body.style.color = theme.primaryFontColor;
            document.body.style.transition = "background-color 0.3s, color 0.3s";
        }
    }, [theme.primaryColor, theme.primaryFontColor]);
    
    return (
        <ConfigProvider locale={zhCN} theme={{token: {fontFamily: preference.fontFamily}}}>
            <Layout>
                <Header className={"layoutHeader"}>
                    <Row justify={"center"}>
                        <Col span={20} style={{textAlign: "right"}}>
                            <Space align={"center"}>
                                {preference.showGreet && <GreetComponent theme={theme}/>}
                                {preference.showWeather && <WeatherComponent theme={theme}/>}
                                {preference.showTodo && <TodoComponent theme={theme} fontFamily={preference.fontFamily}/>}
                                {preference.showCountdown && <DailyComponent theme={theme} fontFamily={preference.fontFamily}/>}
                                {preference.showFocus && <FocusComponent theme={theme} fontFamily={preference.fontFamily}/>}
                                <MenuComponent
                                    theme={theme}
                                    preference={preference}
                                    getPreference={setPreference}
                                />
                            </Space>
                        </Col>
                    </Row>
                </Header>
                <Content className={"layoutContent"}>
                    <Flex justify="center" align="center" style={{height: "100%"}}>
                        <WallpaperComponent
                            theme={theme}
                            preference={preference}
                            imageData={imageData}
                        />
                        <Flex vertical align="center" gap="middle">
                            {preference.showSearch && <SearchComponent theme={theme}/>}
                            {preference.showSearch && <QuickLinkComponent theme={theme} fontFamily={preference.fontFamily}/>}
                        </Flex>
                    </Flex>
                </Content>
                <Footer className={"layoutFooter"}>
                    <Row justify="center">
                        <Col xs={0} sm={0} md={20} lg={20} xl={20} xxl={20} style={{textAlign: "right"}}>
                            <Space align={"center"}>
                                <AuthorComponent
                                    theme={theme}
                                    fontFamily={preference.fontFamily}
                                    imageData={imageData}
                                />
                                <HistoryComponent
                                    theme={theme}
                                    fontFamily={preference.fontFamily}
                                    imageHistory={imageHistory}
                                />
                                {storageLoaded && (
                                    <RefreshWallpaperComponent
                                        theme={theme}
                                        preference={preference}
                                        getImageData={getImageData}
                                        getImageHistory={setImageHistory}
                                    />
                                )}
                            </Space>
                        </Col>
                    </Row>
                </Footer>
            </Layout>
        </ConfigProvider>
    );
}

export default App;
