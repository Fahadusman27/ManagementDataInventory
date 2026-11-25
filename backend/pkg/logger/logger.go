package logger

import (
	"log"
	"os"
)

type Logger struct {
	InfoLogger  *log.Logger
	ErrorLogger *log.Logger
	WarnLogger  *log.Logger
}

var AppLogger *Logger

func InitLogger() *Logger {
	AppLogger = &Logger{
		InfoLogger:  log.New(os.Stdout, "📘 [INFO] ", log.Ldate|log.Ltime|log.Lshortfile),
		WarnLogger:  log.New(os.Stdout, "⚠️ [WARN] ", log.Ldate|log.Ltime|log.Lshortfile),
		ErrorLogger: log.New(os.Stderr, "❌ [ERROR] ", log.Ldate|log.Ltime|log.Lshortfile),
	}
	return AppLogger
}

func LogInfo(format string, v ...interface{}) {
	if AppLogger != nil && AppLogger.InfoLogger != nil {
		AppLogger.InfoLogger.Printf(format, v...)
	} else {
		log.Printf("[INFO] "+format, v...)
	}
}

func LogWarn(format string, v ...interface{}) {
	if AppLogger != nil && AppLogger.WarnLogger != nil {
		AppLogger.WarnLogger.Printf(format, v...)
	} else {
		log.Printf("[WARN] "+format, v...)
	}
}

func LogError(format string, v ...interface{}) {
	if AppLogger != nil && AppLogger.ErrorLogger != nil {
		AppLogger.ErrorLogger.Printf(format, v...)
	} else {
		log.Printf("[ERROR] "+format, v...)
	}
}
