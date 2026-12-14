import React from 'react'
import {COLOR, FUTURE_IMPL} from '../../../../common/constant'
import * as Icon from 'ubs-icons';
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UPopup from "ubs-framework/v2/UPopup";
import UInput from "ubs-framework/v2/UInput";

const SWModuleCheckbox = ({ moduleKey, value, handle, readonly,_P_PI }) => {
    return (
        <div className='u_col-6 org_key'>
            <div className="u_flex-align">
                <UCheckBox
                    id={moduleKey}
                    label={value.title}
                    className='u_text-c'
                    checked={value.value}
                    disabled={value.disabled || readonly}
                    disableClass={value.disabled || readonly}
                    onChange={(e) => {
                        handle.selectOneModel(e, moduleKey)}}
                />
                {FUTURE_IMPL.find(e => e?.toLowerCase() === value?.title?.toLowerCase())?.length > 0 && <UPopup
                    params={{className: "u_tooltip"}}
                    desc={<div className="u_color-white">
                        <p>Future Implementation</p>
                    </div>}
                >
                    <span className="u_cp u_ml-10 u_mt-4" ><Icon.InfoTooltip size={12} fill={COLOR.u_orange} /></span>
                </UPopup>}
            </div>
            <div className='org_key_action'>
                {_P_PI?.read &&<label>
                    {value.price > 0 ? `${value.limit > 0 ? value.limit : '0'}|${value.price > 0 ? value.price : ''}₹` : ''}
                    {!value.disabled && value.price > 0 && !readonly &&
                        <div onClick={()=>handle.delete(moduleKey)} style={{display:'flex', cursor:'pointer'}}>
                            <Icon.Delete size={12} fill={COLOR.u_red} />
                        </div>
                    }
                </label>}
                <UPopup
                    params={{
                        className: `u_tooltip_plan`,
                        position: "bottom right",
                        on: ['click'],
                        open: false,
                        arrow: false,
                        contentStyle: { zIndex: 1112 },
                        keepTooltipInside: false,
                        onClose: () => {},
                        disabled: value.limit < 0 || readonly
                    }}
                    desc={<>
                        <div className="u_col-12">
                            <UInput label="Limit" asterisk>
                                <input type="text" name="limit" placeholder=" " value={value.limit}
                                    onChange={(e) => handle.inputChange(e, moduleKey)}
                                    className={"u_login-input " + (value.unit ? 'add_edge' : '')} disabled={readonly} />
                                {value.unit && <div className='input_label_plan'>{value.unit}</div>}
                            </UInput>
                        </div>
                         <div className="u_col-12">
                            <UInput label="Price" asterisk>
                                <input type="text" name="price" placeholder=" " value={value.price}
                                    onChange={(e) => handle.inputChange(e, moduleKey)}
                                    className={"u_login-input " + (value.price ? 'add_edge' : '')} disabled={readonly}/>
                                <div className='input_label_plan'>INR</div>
                            </UInput>
                        </div>
                    </>}
                >
                    <span className={"u_add-btn u_flex u_cp u_ml-10" + (value?.value && value?.price > 0 ? '' : ' disabled_plus')} onClick={() => {

                    }}>
                        <Icon.Plus size={10} className="u_m-auto" fill={value?.value && value?.price > 0 ? COLOR.u_white : COLOR.u_blue} />
                    </span>
                </UPopup>
            </div>
        </div>
    )
}

export default SWModuleCheckbox