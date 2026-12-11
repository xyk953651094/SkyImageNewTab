import React, {useMemo, useState} from "react";
import {Button, Carousel, Col, Empty, Flex, Image, List, message, Popover, Row, Space, Spin, Typography} from "antd";
import {HistoryOutlined, FileImageOutlined} from "@ant-design/icons";
import {unsplashUrl} from "../TypeScripts/PublicConstants";
import {createThemedMessage, isEmpty} from "../TypeScripts/PublicFunctions";
import "../StyleSheets/PublicStyles.scss"
import {ImageHistoryItemInterface, ThemeInterface} from "../TypeScripts/PublicInterface";
import {HoverButton} from "./PublicComponents/PublicButton";

const {Text} = Typography;

interface HistoryComponentProps {
    theme: ThemeInterface;
    fontFamily: string;
    imageHistory: ImageHistoryItemInterface[];
}

function HistoryComponent(props: HistoryComponentProps) {
    const [activeIndex, setActiveIndex] = useState<number>(0);
    
    const themedMessage = createThemedMessage(props.theme, props.fontFamily, message);
    
    // 传进来的历史始终是旧图在前，只有展示要反转成最新一张打头
    const displayHistory = useMemo(() => [...props.imageHistory].reverse(), [props.imageHistory]);
    // 链接跟着当前这一格派生，新图插到队首让索引位移时也不会和看到的图对不上
    const imageLink = displayHistory[activeIndex]?.imageLink ?? "";
    
    function imageLinkBtnOnClick() {
        if (!isEmpty(imageLink)) {
            window.open(imageLink + unsplashUrl, "_blank");
        } else {
            themedMessage.error("无跳转链接");
        }
    }
    
    function carouselOnChange(currentIndex: number) {
        setActiveIndex(currentIndex);
    }
    
    const popoverTitle = (
        <Row align={"middle"}>
            <Col span={8}>
                <Text style={{color: props.theme.secondaryFontColor, fontSize: "16px"}}>{"历史图片"}</Text>
            </Col>
            <Col span={16} style={{textAlign: "right"}}>
                <Space>
                    <HoverButton theme={props.theme} icon={<FileImageOutlined />} onClick={imageLinkBtnOnClick}>
                        {"查看原图"}
                    </HoverButton>
                </Space>
            </Col>
        </Row>
    );
    
    const popoverContent = (
        <List split={false}>
            {displayHistory.length === 0 ? (
                <List.Item>
                    <Flex justify="center" align="center" style={{width: "400px"}}>
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} styles={{description: {color: props.theme.secondaryFontColor} }} />
                    </Flex>
                </List.Item>
            ) : (
                <List.Item>
                    <Carousel effect="fade" afterChange={carouselOnChange} arrows
                              style={{width: "400px", height: "250px"}}>
                        {
                            displayHistory.map((item) => {
                                return (
                                    <div key={item.index}
                                         style={{width: "400px", height: "250px", lineHeight: "250px"}}>
                                        <Image
                                            width={"400px"}
                                            height={"250px"}
                                            preview={false}
                                            alt={"暂无图片"}
                                            src={item.imageUrl}
                                            style={{borderRadius: "8px"}}
                                            placeholder={
                                                <Flex justify="center" align="center" style={{width: "400px", height: "250px", borderRadius: "8px"}}>
                                                    <Spin description="加载中，请稍后..."/>
                                                </Flex>
                                            }
                                        />
                                    </div>
                                )
                            })
                        }
                    </Carousel>
                </List.Item>
            )}
        </List>
    );
    
    return (
        <Popover title={popoverTitle} content={popoverContent} placement={"topRight"}
                 color={props.theme.secondaryColor}
                 styles={{root: {minWidth: "400px"}}}>
            <Button icon={<HistoryOutlined/>} size={"large"}
                    type={"primary"}
                    className={"floatingButton"}
                    style={{
                        cursor: "default",
                        backgroundColor: props.theme.secondaryColor,
                        color: props.theme.secondaryFontColor
                    }}
            />
        </Popover>
    );
}

export default React.memo(HistoryComponent);