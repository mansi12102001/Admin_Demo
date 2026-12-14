import {stageService} from "../service";
import {ERROR} from "./common";

export function stagesData(data, next) {
    return (dispatch) => {
        stageService.stagesData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        stages: response?.result?.map(data => ({
                            ...data,
                            value: data._id,
                            label: data.title
                        })),
                        searchList: response?.result
                    }
                    dispatch({type: 'STAGES_DATA', payload: data})
                    break;
                default:
                    break;
            }
        })
    }
}
