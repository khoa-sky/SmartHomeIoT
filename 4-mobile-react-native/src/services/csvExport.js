import { Alert } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  fetchMobileExportCsv,
  MOBILE_EXPORT_CSV_FILE_NAME
} from './mobileApi';

export async function exportMobileCsv(serverIp) {
  try {
    const { text } = await fetchMobileExportCsv(serverIp);
    const file = new File(Paths.cache, MOBILE_EXPORT_CSV_FILE_NAME);
    await file.write(text, { encoding: 'utf8' });

    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert(
        'Xuất CSV thất bại',
        'Thiết bị này không hỗ trợ chia sẻ tệp. Hãy kiểm tra phiên bản Expo Go.'
      );
      return false;
    }

    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Báo cáo CSV Smart Home'
    });
    return true;
  } catch (error) {
    const message =
      error?.status === 401
        ? 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại rồi thử xuất CSV.'
        : error?.message ||
          'Không xuất được báo cáo CSV. Hãy kiểm tra kết nối và địa chỉ máy chủ.';
    Alert.alert('Xuất CSV thất bại', message);
    return false;
  }
}
