package ru.naumov.mebelshik;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MebelPlugin.class); // голос, Загрузки, внешние ссылки
        super.onCreate(savedInstanceState);
    }
}
