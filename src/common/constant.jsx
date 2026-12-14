const getS3BaseUrl = () => {
    const currentUrl = window.location.href;
    
    if (currentUrl.includes('.superworks.com')) {
        return 'https://files.superworks.com/';
    }
    
    if (currentUrl.includes('.superworks.app')) {
        return 'https://files.superworks.app/';
    }
    
    return 'https://artoon-ubs.s3.amazonaws.com/';
};

export const constant = {
    S3_URL: getS3BaseUrl()
}
export const PAGINATION = {
    CURRENT_PAGE: 1,
    LIMIT: 20
}
export const ALLOCATION = {
    ATTENDANCE_REPROCESS: ['F4u87vQw4x', 'lAFrCdJqGQ']
}
export const REGEX = {
    number: /\d/, // /^(?=.*?[0-9])/
    upperCase: /[A-Z]/, // /^(?=.*?[A-Z])/
    lowerCase: /[a-z]/, // /^(?=.*?[a-z])/
    specialChar: /[`!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~]/,
    AT: /(\<@(.*?)\|(.*?)\>)/gim,
    ACTIVITY: /(\<\$(.*?)\|(.*?)\>)/gim,
    EMOJI: /(?:\:([^\:]+)\:)/gim,
    EMOJI_SKIN: /(?:\:([^\:]+)\:)(?:\:skin-tone-(\d)\:)/gim,
}
export const BANK_INFO_COUNTRY = [
    {value: 'INDIA', label: 'India ', type : 1},
    {value: 'UAE', label: 'United Arab Emirates',type : 2},
    {value: 'SINGAPORE', label: 'Singapore', type : 3},
    {value: 'EGYPT', label: ' Egypt', type : 4},
    {value: 'QATAR', label: ' Qatar', type : 5},
    {value: 'NIGERIA', label: ' Nigeria', type : 6},
]
export const ATTENDANCE_REPROCESS_OPTION = [
    {label: "ALL Employees" , value: 1},
    {label: "Selected Employees" , value: 2},
    {label: "Location" , value: 3},
    {label: "Company" , value: 4},
]
export const TOTAL_EMPLOYEE = [
    {label: "1-15", value: "1-15"},
    {label: "16-50", value: "16-50"},
    {label: "51-100", value: "51-100"},
    {label: "100+", value: "100+"},
]
export const CLOCK_IN = [
    {label: "0%-50%", value: "0-50"},
    {label: "51%-80%", value: "51-80"},
    {label: "81%+", value: "81+"},
]
export const TASK = [
    {label: "0-25", value: "0-25"},
    {label: "26-75", value: "26-75"},
    {label: "76+", value: "76+"},
]
export const MESSAGE = [
    {label: "0-100", value: "0-100"},
    {label: "101-250", value: "101-250"},
    {label: "251+", value: "251+"},
]
export const PROJECT = [
    {label: "0-10", value: "0-10"},
    {label: "11-50", value: "11-50"},
    {label: "51+", value: "51+"},
]
export const LIMIT = {
    PAGINATION: 100,
    DE_BOUNCING_TIME_OUT_TASK: 1000,
    SEARCH_CHARACTER: 2,
    TOAST_TIME_OUT: 5000,
    DE_BOUNCING_TIME_OUT: 500,
};
export const FILE = {
    IMAGES: /\.(svg|png|apng|jpeg|jpg|ico|hdr|bmp|webp|gif|tiff|tif|jp2|rgb|dds|cur|tga|heic|jfif|pgm|jpe|xpm|exr|map|ppm|g3|wbmp|jbg|pcx|pdb|avif|jps|rgba|heif|fax|xbm|yuv|pcd|pict|xwd|pal|vips|pgx|pbm|jbig|picon|ras|pct|fts|hrz|ipl|mng|mtv|otb|palm|pam|pfm|pnm|rgbo|sgi|sun|uyvy|viff|xv|g4|rgf|six|sixel|jif|jfi)$/i,
    VIDEO: /\.(avi|wmv|mpeg|webm|mov|mpg|divx|mpeg-2|3gp|flv|swf|m4v|ogv|mkv|mjpeg|vob|xvid|mts|av1|ts|avchd|hevc|asf|mxf|m2v|3g2|rmvb|m2ts|wtv|f4v|rm|mp4)$/i,
    AUDIO: /\.(mp3|wav|ogg|wma|m4a|flac|mp2|aac|aiff|m4r|amr|ac3|opus|gsm|wve|w64|caf|fssd|vox|dts|amb|txw|au|spx|wv|voc|tta|ra|oga|pvf|prc|maud|8svx|snd|sndr|sndt|avr|cdda|cvs|cvsd|cvu|dvms|vms|fap|paf|sou|gsrt|hcom|htk|ima|ircam|sln|sph|nist|smp|sd2)$/i,
    EXCLUDES: ['exe', 'EXE', 'dmg', 'msi'],
    DOCS: /\.(.doc|.docx|.DOC|.DOCX|.pdf|.PDF)$/i,
    // MIXFILES: /\.(svg|png|apng|jpeg|jpg|ico|hdr|bmp|webp|gif|tiff|tif|jp2|rgb|dds|cur|tga|heic|jfif|pgm|jpe|xpm|exr|map|ppm|g3|wbmp|jbg|pcx|pdb|avif|jps|rgba|heif|fax|xbm|yuv|pcd|pict|xwd|pal|vips|pgx|pbm|jbig|picon|ras|pct|fts|hrz|ipl|mng|mtv|otb|palm|pam|pfm|pnm|rgbo|sgi|sun|uyvy|viff|xv|g4|rgf|six|sixel|jif|jfi|doc|docx|DOC|DOCX|pdf|PDF)$/i,
    MIXFILES: /\.(png|apng|jpeg|jpg|pdf|PDF)$/i,
    MIXDOC: /\.(png|apng|jpeg|jpg|pdf|PDF|doc|docx|DOC|DOCX|xlsx|xls|rtf)$/i,
    ELSXFILES: /\.(xlsx|XLSX)$/i,
};
export const FORMAT = {
    DATE_TIME: "DD-MM-YYYY hh:mm:ss A",
    MONTH_DATE_TIME: 'MMM DD, YYYY hh:mm A',
}
export const TYPE = [{label: 'New', value: 'NEW'},
    {label: 'Bug', value: 'BUG'},
    {label: 'Enhancement', value: 'ENHANCEMENT'},
]
export const RELEASE_FILTER = [
    {label: 'All Version', value: 0},
    {label: 'Unpublished Version', value: 1},
    {label: 'Published Version', value: 2},
]
export const INQUIRY = {
    list: [{value: 'new', label: 'New',},
        {value: 'connected', label: 'Connected'},
        {value: 'win', label: 'Win'},
        {value: 'lose', label: 'Lose'},
        {value: 'deleted', label: 'Deleted'},
    ],
    referral: [
        {value: 0, label: 'All Company'},
        {value: 1, label: 'Partner Exists'},
        {value: 2, label: 'Partner Not Exists'},
    ]
}
export const EMP_COUNT = [
    {label: "1-5", value: "1-5"},
    {label: "5-25", value: "5-25"},
    {label: "25-50", value: "25-50"},
    {label: "50-100", value: "50-100"},
    {label: "100-500", value: "100-500"},
    {label: "500-1000", value: "500-1000"},
    {label: "1000+", value: "1000+"}
]
export const INQ_STATUS= [
    {value: "new", label: "New"},
    {value: "connected", label: "Connected"},
    {value: "win", label: "Win"},
    {value: "lose", label: "Lose"},
    {value: "deleted", label: "Deleted"},
]
export const BIOMETRIC_DEVICE = [
    {label: 'Biomax', value: 1},
    {label: 'ESSL', value: 2},
]
export const COUNTRY_CODE = [
    {"name": "Afghanistan", "label": "Afghanistan", "dial_code": "+93", "code": "AF"},
    {"name": "Aland Islands", "label": "Aland Islands", "dial_code": "+358", "code": "AX"},
    {"name": "Albania", "label": "Albania", "dial_code": "+355", "code": "AL"},
    {"name": "Algeria", "label": "Algeria", "dial_code": "+213", "code": "DZ"},
    {"name": "Canada", "label": "Canada", "dial_code": "+1", "code": "CA"},
    {"name": "AmericanSamoa", "label": "AmericanSamoa", "dial_code": "+1684", "code": "AS"},
    {"name": "Andorra", "label": "Andorra", "dial_code": "+376", "code": "AD"},
    {"name": "Angola", "label": "Angola", "dial_code": "+244", "code": "AO"},
    {"name": "Anguilla", "label": "Anguilla", "dial_code": "+1264", "code": "AI"},
    {"name": "Antarctica", "label": "Antarctica", "dial_code": "+672", "code": "AQ"},
    {"name": "Antigua and Barbuda", "label": "Antigua and Barbuda", "dial_code": "+1268", "code": "AG"},
    {"name": "Argentina", "label": "Argentina", "dial_code": "+54", "code": "AR"},
    {"name": "Armenia", "label": "Armenia", "dial_code": "+374", "code": "AM"},
    {"name": "Aruba", "label": "Aruba", "dial_code": "+297", "code": "AW"},
    {"name": "Australia", "label": "Australia", "dial_code": "+61", "code": "AU"},
    {"name": "Austria", "label": "Austria", "dial_code": "+43", "code": "AT"},
    {"name": "Azerbaijan", "label": "Azerbaijan", "dial_code": "+994", "code": "AZ"},
    {"name": "Bahamas", "label": "Bahamas", "dial_code": "+1242", "code": "BS"},
    {"name": "Bahrain", "label": "Bahrain", "dial_code": "+973", "code": "BH"},
    {"name": "Bangladesh", "label": "Bangladesh", "dial_code": "+880", "code": "BD"},
    {"name": "Barbados", "label": "Barbados", "dial_code": "+1246", "code": "BB"},
    {"name": "Belarus", "label": "Belarus", "dial_code": "+375", "code": "BY"},
    {"name": "Belgium", "label": "Belgium", "dial_code": "+32", "code": "BE"},
    {"name": "Belize", "label": "Belize", "dial_code": "+501", "code": "BZ"},
    {"name": "Benin", "label": "Benin", "dial_code": "+229", "code": "BJ"},
    {"name": "Bermuda", "label": "Bermuda", "dial_code": "+1441", "code": "BM"},
    {"name": "Bhutan", "label": "Bhutan", "dial_code": "+975", "code": "BT"},
    {
        "name": "Bolivia, Plurinational State of",
        "label": "Bolivia, Plurinational State of",
        "dial_code": "+591",
        "code": "BO"
    },
    {"name": "Bosnia and Herzegovina", "label": "Bosnia and Herzegovina", "dial_code": "+387", "code": "BA"},
    {"name": "Botswana", "label": "Botswana", "dial_code": "+267", "code": "BW"},
    {"name": "Brazil", "label": "Brazil", "dial_code": "+55", "code": "BR"},
    {
        "name": "British Indian Ocean Territory",
        "label": "British Indian Ocean Territory",
        "dial_code": "+246",
        "code": "IO"
    },
    {"name": "Brunei Darussalam", "label": "Brunei Darussalam", "dial_code": "+673", "code": "BN"},
    {"name": "Bulgaria", "label": "Bulgaria", "dial_code": "+359", "code": "BG"},
    {"name": "Burkina Faso", "label": "Burkina Faso", "dial_code": "+226", "code": "BF"},
    {"name": "Burundi", "label": "Burundi", "dial_code": "+257", "code": "BI"},
    {"name": "Cambodia", "label": "Cambodia", "dial_code": "+855", "code": "KH"},
    {"name": "Cameroon", "label": "Cameroon", "dial_code": "+237", "code": "CM"},

    {"name": "Cape Verde", "label": "Cape Verde", "dial_code": "+238", "code": "CV"},
    {"name": "Cayman Islands", "label": "Cayman Islands", "dial_code": "+ 345", "code": "KY"},
    {"name": "Central African Republic", "label": "Central African Republic", "dial_code": "+236", "code": "CF"},
    {"name": "Chad", "label": "Chad", "dial_code": "+235", "code": "TD"},
    {"name": "Chile", "label": "Chile", "dial_code": "+56", "code": "CL"},
    {"name": "China", "label": "China", "dial_code": "+86", "code": "CN"},
    {"name": "Christmas Island", "label": "Christmas Island", "dial_code": "+61", "code": "CX"},
    {"name": "Cocos (Keeling) Islands", "label": "Cocos (Keeling) Islands", "dial_code": "+61", "code": "CC"},
    {"name": "Colombia", "label": "Colombia", "dial_code": "+57", "code": "CO"},
    {"name": "Comoros", "label": "Comoros", "dial_code": "+269", "code": "KM"},
    {"name": "Congo", "label": "Congo", "dial_code": "+242", "code": "CG"},
    {
        "name": "Congo, The Democratic Republic of the Congo",
        "label": "Congo, The Democratic Republic of the Congo",
        "dial_code": "+243",
        "code": "CD"
    },
    {"name": "Cook Islands", "label": "Cook Islands", "dial_code": "+682", "code": "CK"},
    {"name": "Costa Rica", "label": "Costa Rica", "dial_code": "+506", "code": "CR"},
    {"name": "Cote d'Ivoire", "label": "Cote d'Ivoire", "dial_code": "+225", "code": "CI"},
    {"name": "Croatia", "label": "Croatia", "dial_code": "+385", "code": "HR"},
    {"name": "Cuba", "label": "Cuba", "dial_code": "+53", "code": "CU"},
    {"name": "Cyprus", "label": "Cyprus", "dial_code": "+357", "code": "CY"},
    {"name": "Czech Republic", "label": "Czech Republic", "dial_code": "+420", "code": "CZ"},
    {"name": "Denmark", "label": "Denmark", "dial_code": "+45", "code": "DK"},
    {"name": "Djibouti", "label": "Djibouti", "dial_code": "+253", "code": "DJ"},
    {"name": "Dominica", "label": "Dominica", "dial_code": "+1767", "code": "DM"},
    {"name": "Dominican Republic", "label": "Dominican Republic", "dial_code": "+1849", "code": "DO"},
    {"name": "Ecuador", "label": "Ecuador", "dial_code": "+593", "code": "EC"},
    {"name": "Egypt", "label": "Egypt", "dial_code": "+20", "code": "EG"},
    {"name": "El Salvador", "label": "El Salvador", "dial_code": "+503", "code": "SV"},
    {"name": "Equatorial Guinea", "label": "Equatorial Guinea", "dial_code": "+240", "code": "GQ"},
    {"name": "Eritrea", "label": "Eritrea", "dial_code": "+291", "code": "ER"},
    {"name": "Estonia", "label": "Estonia", "dial_code": "+372", "code": "EE"},
    {"name": "Ethiopia", "label": "Ethiopia", "dial_code": "+251", "code": "ET"},
    {
        "name": "Falkland Islands (Malvinas)",
        "label": "Falkland Islands (Malvinas)",
        "dial_code": "+500",
        "code": "FK"
    },
    {"name": "Faroe Islands", "label": "Faroe Islands", "dial_code": "+298", "code": "FO"},
    {"name": "Fiji", "label": "Fiji", "dial_code": "+679", "code": "FJ"},
    {"name": "Finland", "label": "Finland", "dial_code": "+358", "code": "FI"},
    {"name": "France", "label": "France", "dial_code": "+33", "code": "FR"},
    {"name": "French Guiana", "label": "French Guiana", "dial_code": "+594", "code": "GF"},
    {"name": "French Polynesia", "label": "French Polynesia", "dial_code": "+689", "code": "PF"},
    {"name": "Gabon", "label": "Gabon", "dial_code": "+241", "code": "GA"},
    {"name": "Gambia", "label": "Gambia", "dial_code": "+220", "code": "GM"},
    {"name": "Georgia", "label": "Georgia", "dial_code": "+995", "code": "GE"},
    {"name": "Germany", "label": "Germany", "dial_code": "+49", "code": "DE"},
    {"name": "Ghana", "label": "Ghana", "dial_code": "+233", "code": "GH"},
    {"name": "Gibraltar", "label": "Gibraltar", "dial_code": "+350", "code": "GI"},
    {"name": "Greece", "label": "Greece", "dial_code": "+30", "code": "GR"},
    {"name": "Greenland", "label": "Greenland", "dial_code": "+299", "code": "GL"},
    {"name": "Grenada", "label": "Grenada", "dial_code": "+1473", "code": "GD"},
    {"name": "Guadeloupe", "label": "Guadeloupe", "dial_code": "+590", "code": "GP"},
    {"name": "Guam", "label": "Guam", "dial_code": "+1671", "code": "GU"},
    {"name": "Guatemala", "label": "Guatemala", "dial_code": "+502", "code": "GT"},
    {"name": "Guernsey", "label": "Guernsey", "dial_code": "+44", "code": "GG"},
    {"name": "Guinea", "label": "Guinea", "dial_code": "+224", "code": "GN"},
    {"name": "Guinea-Bissau", "label": "Guinea-Bissau", "dial_code": "+245", "code": "GW"},
    {"name": "Guyana", "label": "Guyana", "dial_code": "+595", "code": "GY"},
    {"name": "Haiti", "label": "Haiti", "dial_code": "+509", "code": "HT"},
    {
        "name": "Holy See (Vatican City State)",
        "label": "Holy See (Vatican City State)",
        "dial_code": "+379",
        "code": "VA"
    },
    {"name": "Honduras", "label": "Honduras", "dial_code": "+504", "code": "HN"},
    {"name": "Hong Kong", "label": "Hong Kong", "dial_code": "+852", "code": "HK"},
    {"name": "Hungary", "label": "Hungary", "dial_code": "+36", "code": "HU"},
    {"name": "Iceland", "label": "Iceland", "dial_code": "+354", "code": "IS"},
    {"name": "India", "label": "India", "dial_code": "+91", "code": "IN"},
    {"name": "Indonesia", "label": "Indonesia", "dial_code": "+62", "code": "ID"},
    {
        "name": "Iran, Islamic Republic of Persian Gulf",
        "label": "Iran, Islamic Republic of Persian Gulf",
        "dial_code": "+98",
        "code": "IR"
    },
    {"name": "Iraq", "label": "Iraq", "dial_code": "+964", "code": "IQ"},
    {"name": "Ireland", "label": "Ireland", "dial_code": "+353", "code": "IE"},
    {"name": "Isle of Man", "label": "Isle of Man", "dial_code": "+44", "code": "IM"},
    {"name": "Israel", "label": "Israel", "dial_code": "+972", "code": "IL"},
    {"name": "Italy", "label": "Italy", "dial_code": "+39", "code": "IT"},
    {"name": "Jamaica", "label": "Jamaica", "dial_code": "+1876", "code": "JM"},
    {"name": "Japan", "label": "Japan", "dial_code": "+81", "code": "JP"},
    {"name": "Jersey", "label": "Jersey", "dial_code": "+44", "code": "JE"},
    {"name": "Jordan", "label": "Jordan", "dial_code": "+962", "code": "JO"},
    {"name": "Kazakhstan", "label": "Kazakhstan", "dial_code": "+77", "code": "KZ"},
    {"name": "Kenya", "label": "Kenya", "dial_code": "+254", "code": "KE"},
    {"name": "Kiribati", "label": "Kiribati", "dial_code": "+686", "code": "KI"},
    {
        "name": "Korea, Democratic People's Republic of Korea",
        "label": "Korea, Democratic People's Republic of Korea",
        "dial_code": "+850",
        "code": "KP"
    },
    {
        "name": "Korea, Republic of South Korea",
        "label": "Korea, Republic of South Korea",
        "dial_code": "+82",
        "code": "KR"
    },
    {"name": "Kuwait", "label": "Kuwait", "dial_code": "+965", "code": "KW"},
    {"name": "Kyrgyzstan", "label": "Kyrgyzstan", "dial_code": "+996", "code": "KG"},
    {"name": "Laos", "label": "Laos", "dial_code": "+856", "code": "LA"},
    {"name": "Latvia", "label": "Latvia", "dial_code": "+371", "code": "LV"},
    {"name": "Lebanon", "label": "Lebanon", "dial_code": "+961", "code": "LB"},
    {"name": "Lesotho", "label": "Lesotho", "dial_code": "+266", "code": "LS"},
    {"name": "Liberia", "label": "Liberia", "dial_code": "+231", "code": "LR"},
    {"name": "Libyan Arab Jamahiriya", "label": "Libyan Arab Jamahiriya", "dial_code": "+218", "code": "LY"},
    {"name": "Liechtenstein", "label": "Liechtenstein", "dial_code": "+423", "code": "LI"},
    {"name": "Lithuania", "label": "Lithuania", "dial_code": "+370", "code": "LT"},
    {"name": "Luxembourg", "label": "Luxembourg", "dial_code": "+352", "code": "LU"},
    {"name": "Macao", "label": "Macao", "dial_code": "+853", "code": "MO"},
    {"name": "Macedonia", "label": "Macedonia", "dial_code": "+389", "code": "MK"},
    {"name": "Madagascar", "label": "Madagascar", "dial_code": "+261", "code": "MG"},
    {"name": "Malawi", "label": "Malawi", "dial_code": "+265", "code": "MW"},
    {"name": "Malaysia", "label": "Malaysia", "dial_code": "+60", "code": "MY"},
    {"name": "Maldives", "label": "Maldives", "dial_code": "+960", "code": "MV"},
    {"name": "Mali", "label": "Mali", "dial_code": "+223", "code": "ML"},
    {"name": "Malta", "label": "Malta", "dial_code": "+356", "code": "MT"},
    {"name": "Marshall Islands", "label": "Marshall Islands", "dial_code": "+692", "code": "MH"},
    {"name": "Martinique", "label": "Martinique", "dial_code": "+596", "code": "MQ"},
    {"name": "Mauritania", "label": "Mauritania", "dial_code": "+222", "code": "MR"},
    {"name": "Mauritius", "label": "Mauritius", "dial_code": "+230", "code": "MU"},
    {"name": "Mayotte", "label": "Mayotte", "dial_code": "+262", "code": "YT"},
    {"name": "Mexico", "label": "Mexico", "dial_code": "+52", "code": "MX"},
    {
        "name": "Micronesia, Federated States of Micronesia",
        "label": "Micronesia, Federated States of Micronesia",
        "dial_code": "+691",
        "code": "FM"
    },
    {"name": "Moldova", "label": "Moldova", "dial_code": "+373", "code": "MD"},
    {"name": "Monaco", "label": "Monaco", "dial_code": "+377", "code": "MC"},
    {"name": "Mongolia", "label": "Mongolia", "dial_code": "+976", "code": "MN"},
    {"name": "Montenegro", "label": "Montenegro", "dial_code": "+382", "code": "ME"},
    {"name": "Montserrat", "label": "Montserrat", "dial_code": "+1664", "code": "MS"},
    {"name": "Morocco", "label": "Morocco", "dial_code": "+212", "code": "MA"},
    {"name": "Mozambique", "label": "Mozambique", "dial_code": "+258", "code": "MZ"},
    {"name": "Myanmar", "label": "Myanmar", "dial_code": "+95", "code": "MM"},
    {"name": "Namibia", "label": "Namibia", "dial_code": "+264", "code": "NA"},
    {"name": "Nauru", "label": "Nauru", "dial_code": "+674", "code": "NR"},
    {"name": "Nepal", "label": "Nepal", "dial_code": "+977", "code": "NP"},
    {"name": "Netherlands", "label": "Netherlands", "dial_code": "+31", "code": "NL"},
    {"name": "Netherlands Antilles", "label": "Netherlands Antilles", "dial_code": "+599", "code": "AN"},
    {"name": "New Caledonia", "label": "New Caledonia", "dial_code": "+687", "code": "NC"},
    {"name": "New Zealand", "label": "New Zealand", "dial_code": "+64", "code": "NZ"},
    {"name": "Nicaragua", "label": "Nicaragua", "dial_code": "+505", "code": "NI"},
    {"name": "Niger", "label": "Niger", "dial_code": "+227", "code": "NE"},
    {"name": "Nigeria", "label": "Nigeria", "dial_code": "+234", "code": "NG"},
    {"name": "Niue", "label": "Niue", "dial_code": "+683", "code": "NU"},
    {"name": "Norfolk Island", "label": "Norfolk Island", "dial_code": "+672", "code": "NF"},
    {"name": "Northern Mariana Islands", "label": "Northern Mariana Islands", "dial_code": "+1670", "code": "MP"},
    {"name": "Norway", "label": "Norway", "dial_code": "+47", "code": "NO"},
    {"name": "Oman", "label": "Oman", "dial_code": "+968", "code": "OM"},
    {"name": "Pakistan", "label": "Pakistan", "dial_code": "+92", "code": "PK"},
    {"name": "Palau", "label": "Palau", "dial_code": "+680", "code": "PW"},
    {
        "name": "Palestinian Territory, Occupied",
        "label": "Palestinian Territory, Occupied",
        "dial_code": "+970",
        "code": "PS"
    },
    {"name": "Panama", "label": "Panama", "dial_code": "+507", "code": "PA"},
    {"name": "Papua New Guinea", "label": "Papua New Guinea", "dial_code": "+675", "code": "PG"},
    {"name": "Paraguay", "label": "Paraguay", "dial_code": "+595", "code": "PY"},
    {"name": "Peru", "label": "Peru", "dial_code": "+51", "code": "PE"},
    {"name": "Philippines", "label": "Philippines", "dial_code": "+63", "code": "PH"},
    {"name": "Pitcairn", "label": "Pitcairn", "dial_code": "+872", "code": "PN"},
    {"name": "Poland", "label": "Poland", "dial_code": "+48", "code": "PL"},
    {"name": "Portugal", "label": "Portugal", "dial_code": "+351", "code": "PT"},
    {"name": "Puerto Rico", "label": "Puerto Rico", "dial_code": "+1939", "code": "PR"},
    {"name": "Qatar", "label": "Qatar", "dial_code": "+974", "code": "QA"},
    {"name": "Romania", "label": "Romania", "dial_code": "+40", "code": "RO"},
    {"name": "Russia", "label": "Russia", "dial_code": "+7", "code": "RU"},
    {"name": "Rwanda", "label": "Rwanda", "dial_code": "+250", "code": "RW"},
    {"name": "Reunion", "label": "Reunion", "dial_code": "+262", "code": "RE"},
    {"name": "Saint Barthelemy", "label": "Saint Barthelemy", "dial_code": "+590", "code": "BL"},
    {
        "name": "Saint Helena, Ascension and Tristan Da Cunha",
        "label": "Saint Helena, Ascension and Tristan Da Cunha",
        "dial_code": "+290",
        "code": "SH"
    },
    {"name": "Saint Kitts and Nevis", "label": "Saint Kitts and Nevis", "dial_code": "+1869", "code": "KN"},
    {"name": "Saint Lucia", "label": "Saint Lucia", "dial_code": "+1758", "code": "LC"},
    {"name": "Saint Martin", "label": "Saint Martin", "dial_code": "+590", "code": "MF"},
    {"name": "Saint Pierre and Miquelon", "label": "Saint Pierre and Miquelon", "dial_code": "+508", "code": "PM"},
    {
        "name": "Saint Vincent and the Grenadines",
        "label": "Saint Vincent and the Grenadines",
        "dial_code": "+1784",
        "code": "VC"
    },
    {"name": "Samoa", "label": "Samoa", "dial_code": "+685", "code": "WS"},
    {"name": "San Marino", "label": "San Marino", "dial_code": "+378", "code": "SM"},
    {"name": "Sao Tome and Principe", "label": "Sao Tome and Principe", "dial_code": "+239", "code": "ST"},
    {"name": "Saudi Arabia", "label": "Saudi Arabia", "dial_code": "+966", "code": "SA"},
    {"name": "Senegal", "label": "Senegal", "dial_code": "+221", "code": "SN"},
    {"name": "Serbia", "label": "Serbia", "dial_code": "+381", "code": "RS"},
    {"name": "Seychelles", "label": "Seychelles", "dial_code": "+248", "code": "SC"},
    {"name": "Sierra Leone", "label": "Sierra Leone", "dial_code": "+232", "code": "SL"},
    {"name": "Singapore", "label": "Singapore", "dial_code": "+65", "code": "SG"},
    {"name": "Slovakia", "label": "Slovakia", "dial_code": "+421", "code": "SK"},
    {"name": "Slovenia", "label": "Slovenia", "dial_code": "+386", "code": "SI"},
    {"name": "Solomon Islands", "label": "Solomon Islands", "dial_code": "+677", "code": "SB"},
    {"name": "Somalia", "label": "Somalia", "dial_code": "+252", "code": "SO"},
    {"name": "South Africa", "label": "South Africa", "dial_code": "+27", "code": "ZA"},
    {"name": "South Sudan", "label": "South Sudan", "dial_code": "+211", "code": "SS"},
    {
        "name": "South Georgia and the South Sandwich Islands",
        "label": "South Georgia and the South Sandwich Islands",
        "dial_code": "+500",
        "code": "GS"
    },
    {"name": "Spain", "label": "Spain", "dial_code": "+34", "code": "ES"},
    {"name": "Sri Lanka", "label": "Sri Lanka", "dial_code": "+94", "code": "LK"},
    {"name": "Sudan", "label": "Sudan", "dial_code": "+249", "code": "SD"},
    {"name": "Suriname", "label": "Suriname", "dial_code": "+597", "code": "SR"},
    {"name": "Svalbard and Jan Mayen", "label": "Svalbard and Jan Mayen", "dial_code": "+47", "code": "SJ"},
    {"name": "Swaziland", "label": "Swaziland", "dial_code": "+268", "code": "SZ"},
    {"name": "Sweden", "label": "Sweden", "dial_code": "+46", "code": "SE"},
    {"name": "Switzerland", "label": "Switzerland", "dial_code": "+41", "code": "CH"},
    {"name": "Syrian Arab Republic", "label": "Syrian Arab Republic", "dial_code": "+963", "code": "SY"},
    {"name": "Taiwan", "label": "Taiwan", "dial_code": "+886", "code": "TW"},
    {"name": "Tajikistan", "label": "Tajikistan", "dial_code": "+992", "code": "TJ"},
    {
        "name": "Tanzania, United Republic of Tanzania",
        "label": "Tanzania, United Republic of Tanzania",
        "dial_code": "+255",
        "code": "TZ"
    },
    {"name": "Thailand", "label": "Thailand", "dial_code": "+66", "code": "TH"},
    {"name": "Timor-Leste", "label": "Timor-Leste", "dial_code": "+670", "code": "TL"},
    {"name": "Togo", "label": "Togo", "dial_code": "+228", "code": "TG"},
    {"name": "Tokelau", "label": "Tokelau", "dial_code": "+690", "code": "TK"},
    {"name": "Tonga", "label": "Tonga", "dial_code": "+676", "code": "TO"},
    {"name": "Trinidad and Tobago", "label": "Trinidad and Tobago", "dial_code": "+1868", "code": "TT"},
    {"name": "Tunisia", "label": "Tunisia", "dial_code": "+216", "code": "TN"},
    {"name": "Turkey", "label": "Turkey", "dial_code": "+90", "code": "TR"},
    {"name": "Turkmenistan", "label": "Turkmenistan", "dial_code": "+993", "code": "TM"},
    {"name": "Turks and Caicos Islands", "label": "Turks and Caicos Islands", "dial_code": "+1649", "code": "TC"},
    {"name": "Tuvalu", "label": "Tuvalu", "dial_code": "+688", "code": "TV"},
    {"name": "Uganda", "label": "Uganda", "dial_code": "+256", "code": "UG"},
    {"name": "Ukraine", "label": "Ukraine", "dial_code": "+380", "code": "UA"},
    {"name": "United Arab Emirates", "label": "United Arab Emirates", "dial_code": "+971", "code": "AE"},
    {"name": "United Kingdom", "label": "United Kingdom", "dial_code": "+44", "code": "GB"},
    {"name": "United States", "label": "United States", "dial_code": "+1", "code": "US"},
    {"name": "Uruguay", "label": "Uruguay", "dial_code": "+598", "code": "UY"},
    {"name": "Uzbekistan", "label": "Uzbekistan", "dial_code": "+998", "code": "UZ"},
    {"name": "Vanuatu", "label": "Vanuatu", "dial_code": "+678", "code": "VU"},
    {
        "name": "Venezuela, Bolivarian Republic of Venezuela",
        "label": "Venezuela, Bolivarian Republic of Venezuela",
        "dial_code": "+58",
        "code": "VE"
    },
    {"name": "Vietnam", "label": "Vietnam", "dial_code": "+84", "code": "VN"},
    {"name": "Virgin Islands, British", "label": "Virgin Islands, British", "dial_code": "+1284", "code": "VG"},
    {"name": "Virgin Islands, U.S.", "label": "Virgin Islands, U.S.", "dial_code": "+1340", "code": "VI"},
    {"name": "Wallis and Futuna", "label": "Wallis and Futuna", "dial_code": "+681", "code": "WF"},
    {"name": "Yemen", "label": "Yemen", "dial_code": "+967", "code": "YE"},
    {"name": "Zambia", "label": "Zambia", "dial_code": "+260", "code": "ZM"},
    {"name": "Zimbabwe", "label": "Zimbabwe", "dial_code": "+263", "code": "ZW"}
]
export const BANK = {
    DATA_TYPE: {
        STRING: 1,
        NUMBER: 2,
        DATE: 3,
        //DROPDOWN:4
    },
    DATE_FORMAT: [
        {name: "DD-MM-YYYY", value: 1, type: 3},
        {name: "MM-DD-YYYY", value: 2, type: 3},
        {name: "YYYY-MM-DD", value: 3, type: 3},
        {name: "YYYY-DD-MM", value: 4, type: 3},
        {name: "YYYY-DD-MM", value: 5, type: 3},
        {name: "DD/MM/YYYY", value: 6, type: 3},
        {name: "MM/DD/YYYY", value: 7, type: 3},
        {name: "YYYY/MM/DD", value: 8, type: 3},
        {name: "YYYY/DD/MM", value: 9, type: 3},
        {name: "YYYY/DD/MM", value: 10, type: 3},
        {name: ",", value: 11, type: 2},
        {name: ".", value: 10, type: 2}
    ],
    FORMAT_TYPE: {
        XSL: 1, CSV: 2, PDF: 3, NOTEPAD: 4
    },
}
export const BANK_DATA_TYPE_OPTION = [
    {label: 'String', value: 1},
    {label: 'Number', value: 2},
    {label: 'Date', value: 3}
]
export const FORMAT_OPTIONS = [
    {label: "DD-MM-YYYY", value: 1, type: 3},
    {label: "MM-DD-YYYY", value: 2, type: 3},
    {label: "YYYY-MM-DD", value: 3, type: 3},
    {label: "YYYY-DD-MM", value: 4, type: 3},
    {label: "YYYY-DD-MM", value: 5, type: 3},
    {label: "DD/MM/YYYY", value: 6, type: 3},
    {label: "MM/DD/YYYY", value: 7, type: 3},
    {label: "YYYY/MM/DD", value: 8, type: 3},
    {label: "YYYY/DD/MM", value: 9, type: 3},
    {label: "YYYY/DD/MM", value: 10, type: 3},
    { label: "DD-MMM-YYYY", value: 11, type: 3 },
    { label: "DD-MMMM-YYYY", value: 12, type: 3 },
    {label: "1234.45", value: 13, type: 2},
    {label: "1234", value: 14, type: 2}
]
export const BANK_FORMAT_TYPE = {
    XSL: 1, CSV: 2, PDF: 3, NOTEPAD: 4
}
export const COLOR = {
    u_title: '#1e2538',
    u_font: '#73788b',
    u_blue: '#007AFF',
    u_lightfont: '#c7c7c7',
    u_gray: '#e4e4e4',
    u_dark_gray: '#7b849e',
    u_datepicker_bg: '#fafbff',
    u_thead_bg: '#fafafb',
    u_icon_bg: '#4E525F',
    u_lightgreen: '#F8FDF8',
    u_darkfont: '#5D6372',
    u_semilight_gray: '#F8F9FE',
    u_white: '#FFFFFF',
    u_green: '#60B158',
    u_orange: '#FFA700',
    u_red: '#FF6961',
}
export const EMP_STATUS = [
    {value: 'all', label: 'All Organizations'},
    {value: 'active', label: 'Active Organizations'},
    {value: 'inactive', label: 'Inactive Organizations'},
];
export const ASSIGN_CONSTANT = {
    BANK_FORMAT: 'BANK_FORMAT',
    IP_RESTRICTION:'ADMIN_IPBLOCKING',
}
export const PAYOUT_STATUS = [
    {value: 0, label: 'Pending'},
    {value: 1, label: 'Approved'},
    {value: 2, label: 'Rejected'},
];
export const MONTHS = [
    {label: "January", value: 1, shortName: "Jan"},
    {label: "February", value: 2, shortName: "Feb"},
    {label: "March", value: 3, shortName: "Mar"},
    {label: "April", value: 4, shortName: "Apr"},
    {label: "May", value: 5, shortName: "May"},
    {label: "June", value: 6, shortName: "Jun"},
    {label: "July", value: 7, shortName: "Jul"},
    {label: "August", value: 8, shortName: "Aug"},
    {label: "September", value: 9, shortName: "Sep"},
    {label: "October", value: 10, shortName: "Oct"},
    {label: "November", value: 11, shortName: "Nov"},
    {label: "December", value: 12, shortName: "Dec"}
]
export const FUTURE_IMPL = ['Attachment size', 'Custom Field', 'Employee', 'Storage', 'Channel', 'One-On-One Chat', 'Mood-O-Meter', 'Survey', 'Project templates', 'Project']
export const API_STATUS = [
    {label: 'Active', color: '#FFA700', value: 1},
    {label: 'Inactive', color: '#60B158', value: 2},
];
export const STATUS_OPTIONS = [
    {label: 'Pending', status: 'pending', color: '#FFA700', value: 1},
    {label: 'Approved', status: 'approved', color: '#60B158', value: 2},
    {label: 'Rejected', status: 'rejected', color: '#FF6961', value: 3},
];
export const STATUS = {
    PENDING: 1,
    APPROVED: 2,
    REJECTED: 3,
    1: "Pending",
    2: "Approved",
    3: "Rejected",
}
export const ADHAAR_PAN_API_TYPE = [
    {label: 'Adhaar Verification', value: 1},
    {label: 'PAN Verification', value: 2},
    {label: 'Adhaar-Pan Link Status', value: 3},
    {label: 'Document OCR Scan', value: 6},
]
export const API_METHOD = [
    {label: 'GET', value: 'GET'},
    {label: 'POST', value: 'POST'},
]
export const VERIFICATION_STATUS = [
    {label: 'Success', color: '#60B158', value: 1},
    {label: 'Failed', color: '#FF6961', value: 2},
];
export const FIELDS = [
    {label: 'industry',  value: 1},
    {label: 'businessCategory',  value: 2},
    {label: 'companyClassification',  value: 3},
    {label: 'businessModel',  value: 4},
    {label: 'entityType',  value: 6},
];
export const MASTER_FIELD_NAME_LIMIT = 100;
export const NOT_FILLED_OPTION = {label: 'Not filled', value: 'none'};
export const USER_PREFERENCE = {COMPANY_LIST_FILTER_ORDER: 1};
export const SAVED_FILTER_PAGE = {COMPANY_LIST: 1};
export const SAVED_FILTER_NAME_MAX = 50;
export const SIGNUP_SOURCE_OPTIONS = [
    {value: 'self', label: 'Self sign-up'},
    {value: 'admin', label: 'Added by admin'},
];
export const YES_NO_OPTIONS = [
    {label: 'Yes', value: true},
    {label: 'No', value: false},
];
export const COMPANY_PROFILE_LIMIT = {
    stockTicker: 50,
    sharkTankDetail: 300,
    researchNotes: 2000,
};
export const CATEGORY_LIST = [
    { value: 'no-category', label: 'No Category' },
    { value: 'A', label: 'A' },
    { value: 'B', label: 'B' },
    { value: 'C', label: 'C' },
    { value: 'D', label: 'D' }
];
export const SELECT_OPTIONS = [
    {value: 'all', label: 'All Plan'},
    {value: 'active', label: 'Active Plan'},
    {value: 'inactive', label: 'Inactive Plan'},
];
export const PRODUCT_LIST = [
    'hrms',
    'payroll',
    'pms',
    'chat',
    'survey',
    'recruit',
    'assets',
    'workDiary',
    'track',
    'performance',
    'vms',
    'compliance'
];
export const PRODUCT_ITEMS = [
    { value: 'hrms', label: 'HRMS' },
    { value: 'payroll', label: 'Payroll' },
    { value: 'pms', label: 'PMS' },
    { value: 'chat', label: 'Chat' },
    { value: 'survey', label: 'Survey' },
    { value: 'recruit', label: 'Recruit' },
    { value: 'assets', label: 'Assets' },
    { value: 'workDiary', label: 'Work Diary' },
    { value: 'track', label: 'Track' },
    { value: 'performance', label: 'Performance' },
    { value: 'vms', label: 'VMS' },
    { value: 'compliance', label: 'Compliance' }
];
export const PLAN_TYPE = [
    {value: 1, label: 'Starter'},
    {value: 2, label: 'Professional'},
    {value: 3, label: 'Premium Plus'},
];
export const PLAN_CURRENCY = [
    {value: 'INR', label: 'INR'},
    {value: 'USD', label: 'USD'},
];
export const PAYMENT_STATUS_OPTIONS = [
    {label: 'Paid', status: 'paid', color: '#60B158', value: 1},
    {label: 'Unpaid', status: 'unpaid', color: '#FF6961', value: 2},
    {label: 'Partial', status: 'partial', color: '#007AFF', value: 3},
    {label: 'Cancel', status: 'cancel', color: '#FF6961', value: 4}
];
export const PAYMENT_MODE = [
    { value: 1, label: 'Cash' },
    { value: 2, label: 'UPI' },
    { value: 3, label: 'Card' },
    { value: 4, label: 'Transfer' },
    // system-recorded modes (receipts render these labels; manual approve dropdown stays 1-4)
    { value: 5, label: 'Razorpay' },
    { value: 6, label: 'Wallet' }
];
export const PAYMENT_DURATION = [
    {value: 1, label:'Monthly'},
    {value: 3, label:'Quarterly'},
    {value: 6, label:'Half-Yearly'},
    {value: 12, label:'Yearly'},
];
export const COMPANY_STATUS = [
    {value: 1, label: 'All companies'},
    {value: 2, label: 'Main Companies'},
    {value: 3, label: 'Sub Companies'},
];
export const NOTE_CATEGORY = [
    {value: 1, label: 'Suggestion'},
    {value: 2, label: 'Billing'},
    {value: 3, label: 'Meeting'},
    {value: 4, label: 'Follow up'},
    {value: 5, label: 'General'},
];
export const NOTE_CATEGORY_TAG = [
    {label: 'Suggestion', status: 'suggestion', color: '#60B158', value: 1},
    {label: 'Bill', status: 'billing', color: '#FFA700', value: 2},
    {label: 'Meeting', status: 'meeting', color: '#007AFF', value: 3},
    {label: 'Follow up', status: 'follow up', color: '#9A5BFF', value: 4},
    {label: 'General', status: 'generally', color: '#7B849E', value: 5},
];
export const FACE_CONFIG = {
    metric_to_be_used: {
        type: "select",
        label: "Metric Type",
        default: "l2",
        options: [
            { label: "L2", value: "l2" },
            { label: "Cosine", value: "cosine" }
        ]
    },
    l2_threshold: {
        type: "float",
        label: "L2 Threshold",
        min: 0.01,
        max: 10.0,
        default: 7.4
    },
    cosine_threshold: {
        type: "float",
        label: "Cosine Threshold",
        min: 0.01,
        max: 10.0,
        default: 0.4
    },
    face_anti_spoofing_threshold: {
        type: "float",
        label: "Face Anti Spoofing Threshold",
        min: 0.01,
        max: 10.0,
        default: 0.2
    },
    face_anti_spoofing_laplace_threshold: {
        type: "int",
        label: "Face Anti Spoofing Laplace Threshold",
        min: 1,
        max: 100,
        default: 50
    },
    face_anti_spoofing_laplaceing_threshold: {
        type: "int",
        label: "Face Anti Spoofing Laplaceing Threshold",
        min: 1,
        max: 5000,
        default: 1000
    },
    adaptive_max_templates_per_user: {
        type: "int",
        label: "Face Sample Count",
        min: 0,
        max: 50,
        default: 12
    },
    attendance_log_retention_days: {
        type: "int",
        label: "Attendance Log Retention (Days)",
        min: 1,
        max: 365,
        default: 7
    },
    adaptive_learning_enabled: {
        type: "boolean",
        label: "Adaptive Learning Enabled",
        desc: "Keep improving face templates from successful scans",
        default: false
    },
    is_spoof_detection_enable: {
        type: "boolean",
        label: "Spoof Detection",
        desc: "Block photos and videos — accept live faces only",
        default: true
    },
    is_show_unknown_face: {
        type: "boolean",
        label: "Show Unknown Face",
        desc: "Show a message when a scanned face is not recognized",
        default: false
    },
    is_show_attendance_action_selection: {
        type: "boolean",
        label: "Attendance Action Selection",
        desc: "Ask employee to choose Clock In / Clock Out / Break",
        default: false
    },
    is_show_stable_phone_error: {
        type: "boolean",
        label: "Show Stable Phone Error",
        desc: "Warn when the device is shaking during a scan",
        default: false
    },
    is_scan_stable_face_only: {
        type: "boolean",
        label: "Scan Stable Face Only",
        desc: "Scan only when the face is steady in the frame",
        default: false
    },
    is_show_attendance_logs: {
        type: "boolean",
        label: "Attendance Logs",
        desc: "Show attendance logs in the face app",
        default: false
    }
};

export const FACE_CONFIG_LOG_LABELS = {
    metricToBeUsed: "Metric Type",
    l2Threshold: "L2 Threshold",
    cosineThreshold: "Cosine Threshold",
    adaptiveMaxTemplatesPerUser: "Face Sample Count",
    adaptiveLearningEnabled: "Adaptive Learning Enabled",
    isSpoofDetectionEnable: "Spoof Detection",
    isShowUnknownFace: "Show Unknown Face",
    isShowAttendanceActionSelection: "Attendance Action Selection",
    isShowStablePhoneError: "Show Stable Phone Error",
    isScanStableFaceOnly: "Scan Stable Face Only",
    isShowAttendanceLogs: "Attendance Logs",
    attendanceLogRetentionDays: "Attendance Log Retention (Days)",
    faceAntiSpoofing: {
        threshold: "Face Anti Spoofing Threshold",
        lapLaceThreshold: "Face Anti Spoofing Laplace Threshold",
        lapLacingThreshold: "Face Anti Spoofing Laplaceing Threshold",
    }
};
export const AMOUNT_FORMAT_OPTIONS = [
    { value: 'full', label: 'Full Amount' },
    { value: 'compact', label: 'Compact' }
];

export const OTA_DEFAULT_REGION = 'ap-south-1';

export const OTA_ALL_CHANNELS = ['staging', 'production'];
export const OTA_PLATFORMS = ['android', 'ios'];
export const OTA_RELEASE_FIELDS = ['enabled', 'mandatory', 'releaseNotes'];

export const OTA_LIMITS = {
    notes: 50,
    noteLength: 1000,
    title: 100,
    message: 500,
};

export const OTA_REGEX = {
    semver: /^\d+\.\d+\.\d+$/,
    version: /^\d+(\.\d+){0,2}$/,
    storeUrl: /^https:\/\/(play\.google\.com|apps\.apple\.com|testflight\.apple\.com)\//,
    configKey: /^(staging|production)\/(android|ios)\/(\d+\.\d+\.\d+)\/[^/]+-ota-config\.json$/,
};

export const OTA_DATE_FORMAT = 'DD MMM YYYY, hh:mm A';
export const OTA_CHANNEL_LABEL = {staging: 'Staging', production: 'Production'};
export const OTA_PLATFORM_LABEL = {android: 'Android', ios: 'iOS'};

export const OTA_STATUS = {
    active: {label: 'Live', color: COLOR.u_green, hint: 'Newest enabled release — devices on this app version install it'},
    previous: {label: 'Previous', color: COLOR.u_blue, hint: 'Enabled, but a newer release replaces it; devices fall back to it if the newer one is disabled'},
    disabled: {label: 'Disabled', color: COLOR.u_red, hint: 'Rolled back — devices skip it'},
    binary: {label: 'Store build', color: COLOR.u_font, hint: 'The bundle inside the store build; devices return to it when no release is enabled'},
};

export const OTA_FILTERS = [
    {value: 'all', label: 'All releases'},
    {value: 'active', label: 'Live'},
    {value: 'previous', label: 'Previous'},
    {value: 'disabled', label: 'Disabled'},
    {value: 'mandatory', label: 'Mandatory'},
    {value: 'with-notes', label: 'With release notes'},
];

export const OTA_BULK_LABELS = {
    disable: 'Disable',
    enable: 'Enable',
    mandatory: 'Make mandatory',
    optional: 'Make optional',
    delete: 'Delete disabled',
};

export const OTA_BTN_VARIANTS = {
    white: 'u_bg-white u_b-light u_color-title',
    blue: 'u_bg-blue-10 u_b-blue u_color-white',
    red: 'u_bg-red-1 u_b-light u_color-red',
    soft: 'u_bg-blue-1 u_b-blue u_color-blue',
};
